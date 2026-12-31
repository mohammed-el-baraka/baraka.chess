import 'dart:collection';
import 'dart:convert';
import 'dart:isolate';
import 'dart:math';
import 'package:dartchess/dartchess.dart' show Side;
import 'package:flutter/services.dart' show AssetBundle, rootBundle;
import 'package:http/http.dart' as http;
import '../models/puzzle.dart';
import 'chess_engine.dart';

/// Keep at most 4 decoded shards in RAM at a time (~3,000 puzzles < 1 MB heap)
/// so low-RAM Android devices stay effortlessly fast even over long sessions.
const int _maxCachedShards = 4;

class PuzzleRepository {
  PuzzleRepository({
    AssetBundle? bundle,
    http.Client? client,
    this.useIsolateParsing = true,
  })  : _bundle = bundle ?? rootBundle,
        _client = client ?? http.Client();

  final AssetBundle _bundle;
  final http.Client _client;
  final bool useIsolateParsing;
  final Random _random = Random();

  String _externalBaseUrl = '';
  PuzzleManifest? _manifest;
  final LinkedHashMap<String, List<Puzzle>> _shardCache = LinkedHashMap();
  final Map<String, Future<List<Puzzle>>> _inFlightShards = {};
  final Map<String, Puzzle> _puzzleIndex = {};

  String get externalBaseUrl => _externalBaseUrl;
  List<String> get loadedShardIds => _shardCache.keys.toList(growable: false);
  int get loadedPuzzleCount => _puzzleIndex.length;

  void setExternalBaseUrl(String rawUrl) {
    final normalized = rawUrl.trim().replaceAll(RegExp(r'/+$'), '');
    if (normalized != _externalBaseUrl) {
      _externalBaseUrl = normalized;
      _manifest = null;
      _shardCache.clear();
      _inFlightShards.clear();
      _puzzleIndex.clear();
    }
  }

  void _touchShardLru(String shardId, List<Puzzle> puzzles) {
    _shardCache.remove(shardId);
    _shardCache[shardId] = puzzles;

    while (_shardCache.length > _maxCachedShards) {
      final oldestKey = _shardCache.keys.first;
      final evicted = _shardCache.remove(oldestKey);
      if (evicted != null) {
        for (final p in evicted) {
          _puzzleIndex.remove(p.id);
        }
      }
    }
  }

  Future<String> _readJsonText(String fileName) async {
    if (_externalBaseUrl.isNotEmpty) {
      final uri = Uri.parse('$_externalBaseUrl/$fileName');
      final response =
          await _client.get(uri).timeout(const Duration(seconds: 12));
      if (response.statusCode != 200) {
        throw Exception(
          'HTTP ${response.statusCode} while fetching $fileName from $_externalBaseUrl',
        );
      }
      return response.body;
    }
    return _bundle.loadString('assets/puzzles/$fileName');
  }

  Future<PuzzleManifest> getManifest() async {
    if (_manifest != null) return _manifest!;
    final text = await _readJsonText('manifest.json');
    final decoded = jsonDecode(text) as Map<String, dynamic>;
    final manifest = PuzzleManifest.fromJson(decoded);
    if (manifest.shards.isEmpty) {
      throw Exception('Puzzle manifest contains no shards.');
    }
    _manifest = manifest;
    return manifest;
  }

  Future<List<Puzzle>> loadShard(ShardMetadata shard) async {
    final cached = _shardCache[shard.id];
    if (cached != null) {
      _touchShardLru(shard.id, cached);
      return cached;
    }

    final pending = _inFlightShards[shard.id];
    if (pending != null) return pending;

    final future = () async {
      final text = await _readJsonText(shard.file);
      // Compact v2 ~85 KB shards decode in ~1.2ms without isolate spawn overhead;
      // offload larger external/legacy shards (>256 KB) to a background isolate.
      final puzzles = useIsolateParsing && text.length > 262144
          ? await Isolate.run(() => decodeShardJsonText(text))
          : decodeShardJsonText(text);

      for (final p in puzzles) {
        _puzzleIndex[p.id] = p;
      }
      _touchShardLru(shard.id, puzzles);
      return puzzles;
    }();

    _inFlightShards[shard.id] = future;
    try {
      return await future;
    } finally {
      _inFlightShards.remove(shard.id);
    }
  }

  List<ShardMetadata> getMatchingShards(
    PuzzleManifest manifest,
    FilterOptions filter,
  ) {
    return manifest.shards.where((s) {
      final ratingOverlaps =
          s.maxRating >= filter.minRating && s.minRating <= filter.maxRating;
      if (!ratingOverlaps) return false;
      if (filter.themes.isEmpty) return true;
      return filter.themes.any((t) => (s.themes[t] ?? 0) > 0);
    }).toList(growable: false);
  }

  int _estimateMatchingCount(
    List<ShardMetadata> shards,
    FilterOptions filter,
  ) {
    var total = 0;
    for (final s in shards) {
      final span = max(1, s.maxRating - s.minRating);
      final overMin = max(s.minRating, filter.minRating);
      final overMax = min(s.maxRating, filter.maxRating);
      final ratio = ((overMax - overMin + 1) / (span + 1)).clamp(0.15, 1.0);

      if (filter.themes.isEmpty) {
        total += (s.count * ratio).round();
      } else if (filter.themes.length == 1) {
        total += ((s.themes[filter.themes.first] ?? 0) * ratio).round();
      } else {
        var sum = 0;
        for (final t in filter.themes) {
          sum += s.themes[t] ?? 0;
        }
        total += (min(s.count, sum) * ratio).round();
      }
    }
    return total;
  }

  List<ShardMetadata> _weightedShuffleShards(
    List<ShardMetadata> shards,
    FilterOptions filter,
  ) {
    final scored = shards.map((s) {
      var weight = s.count;
      if (filter.themes.isNotEmpty) {
        weight = 0;
        for (final t in filter.themes) {
          weight += s.themes[t] ?? 0;
        }
        if (weight < 1) weight = 1;
      }
      final key = pow(max(1e-9, _random.nextDouble()), 1.0 / weight).toDouble();
      return (shard: s, key: key);
    }).toList()
      ..sort((a, b) => b.key.compareTo(a.key));
    return scored.map((e) => e.shard).toList(growable: false);
  }

  Future<Puzzle?> pickAdaptivePuzzle({
    required int userRating,
    required Set<String> seenIds,
    String? excludeId,
    Side? preferredSide,
  }) async {
    final manifest = await getManifest();
    if (manifest.shards.isEmpty) return null;

    final tieBreaker = <String, double>{
      for (final s in manifest.shards) s.id: _random.nextDouble(),
    };

    final sortedShards = List<ShardMetadata>.from(manifest.shards)
      ..sort((a, b) {
        final distA = userRating < a.minRating
            ? a.minRating - userRating
            : userRating > a.maxRating
                ? userRating - a.maxRating
                : 0;
        final distB = userRating < b.minRating
            ? b.minRating - userRating
            : userRating > b.maxRating
                ? userRating - b.maxRating
                : 0;
        final cmp = distA.compareTo(distB);
        if (cmp != 0) return cmp;
        return (tieBreaker[a.id] ?? 0).compareTo(tieBreaker[b.id] ?? 0);
      });

    final pool = <Puzzle>[];
    for (var i = 0; i < sortedShards.length; i++) {
      final loaded = await loadShard(sortedShards[i]);
      pool.addAll(loaded);

      final unseenNear = pool
          .where((p) =>
              p.id != excludeId &&
              !seenIds.contains(p.id) &&
              (p.rating - userRating).abs() <= 180)
          .toList();
      if (unseenNear.length >= 6) {
        return _pickClosest(unseenNear, userRating, preferredSide);
      }
      if (i >= 1) {
        final unseenAny = pool
            .where((p) => p.id != excludeId && !seenIds.contains(p.id))
            .toList();
        if (unseenAny.isNotEmpty) {
          return _pickClosest(unseenAny, userRating, preferredSide);
        }
      }
    }

    final unseenFallback =
        pool.where((p) => p.id != excludeId && !seenIds.contains(p.id)).toList();
    if (unseenFallback.isNotEmpty) {
      return _pickClosest(unseenFallback, userRating, preferredSide);
    }

    final recycle = pool.where((p) => p.id != excludeId).toList();
    if (recycle.isNotEmpty) return _pickClosest(recycle, userRating, preferredSide);
    return pool.isEmpty ? null : pool.first;
  }

  /// Lazily loads ONE weighted-random matching shard first instead of parsing
  /// all shards simultaneously — keeping RAM & CPU super light on budget phones.
  Future<({Puzzle? puzzle, int totalMatching})> pickFilteredPuzzle({
    required FilterOptions filter,
    required Set<String> seenIds,
    String? excludeId,
  }) async {
    final manifest = await getManifest();
    final matchingShards = getMatchingShards(manifest, filter);
    if (matchingShards.isEmpty) {
      return (puzzle: null, totalMatching: 0);
    }

    final estimatedTotal = _estimateMatchingCount(matchingShards, filter);
    final orderedShards = _weightedShuffleShards(matchingShards, filter);

    final recyclePool = <Puzzle>[];
    var exactAccum = 0;
    var loadedAll = true;

    for (var i = 0; i < orderedShards.length; i++) {
      final loaded = await loadShard(orderedShards[i]);
      final matchingInShard = <Puzzle>[];

      for (final p in loaded) {
        if (p.rating < filter.minRating || p.rating > filter.maxRating) continue;
        if (filter.themes.isNotEmpty &&
            !filter.themes.any((t) => p.themes.contains(t))) {
          continue;
        }
        matchingInShard.add(p);
      }

      exactAccum += matchingInShard.length;

      final unseen = matchingInShard
          .where((p) => p.id != excludeId && !seenIds.contains(p.id))
          .toList();
      if (unseen.isNotEmpty) {
        if (i < orderedShards.length - 1) loadedAll = false;
        return (
          puzzle: unseen[_random.nextInt(unseen.length)],
          totalMatching: loadedAll ? exactAccum : max(exactAccum, estimatedTotal),
        );
      }

      if (!filter.unseenOnly && recyclePool.length < 32) {
        for (final p in matchingInShard) {
          if (p.id != excludeId) recyclePool.add(p);
        }
      }
    }

    if (exactAccum == 0) return (puzzle: null, totalMatching: 0);
    if (filter.unseenOnly) return (puzzle: null, totalMatching: exactAccum);

    if (recyclePool.isNotEmpty) {
      return (
        puzzle: recyclePool[_random.nextInt(recyclePool.length)],
        totalMatching: exactAccum,
      );
    }
    return (puzzle: null, totalMatching: exactAccum);
  }

  Future<Puzzle?> getPuzzleById(String puzzleId, {int? ratingHint}) async {
    final cached = _puzzleIndex[puzzleId];
    if (cached != null) return cached;

    final manifest = await getManifest();
    final shards = List<ShardMetadata>.from(manifest.shards);
    if (ratingHint != null) {
      shards.sort((a, b) {
        final exactA =
            ratingHint >= a.minRating && ratingHint <= a.maxRating ? 0 : 1;
        final exactB =
            ratingHint >= b.minRating && ratingHint <= b.maxRating ? 0 : 1;
        if (exactA != exactB) return exactA.compareTo(exactB);
        final inA =
            ratingHint >= a.bandMin && ratingHint <= a.bandMax ? 0 : 1;
        final inB =
            ratingHint >= b.bandMin && ratingHint <= b.bandMax ? 0 : 1;
        if (inA != inB) return inA.compareTo(inB);
        final midA = (a.minRating + a.maxRating) ~/ 2;
        final midB = (b.minRating + b.maxRating) ~/ 2;
        return (midA - ratingHint).abs().compareTo((midB - ratingHint).abs());
      });
    }

    for (final shard in shards) {
      await loadShard(shard);
      final found = _puzzleIndex[puzzleId];
      if (found != null) return found;
    }
    return null;
  }

  Puzzle _pickClosest(
    List<Puzzle> candidates,
    int targetRating,
    Side? preferredSide,
  ) {
    final sorted = List<Puzzle>.from(candidates)
      ..sort((a, b) =>
          (a.rating - targetRating).abs().compareTo((b.rating - targetRating).abs()));
    final topN = sorted.take(min(14, sorted.length)).toList(growable: false);
    if (preferredSide != null && _random.nextDouble() < 0.72) {
      final matchingColor = topN
          .where((p) => playerSideFromPuzzle(p) == preferredSide)
          .toList(growable: false);
      if (matchingColor.isNotEmpty) {
        return matchingColor[_random.nextInt(matchingColor.length)];
      }
    }
    return topN[_random.nextInt(topN.length)];
  }
}
