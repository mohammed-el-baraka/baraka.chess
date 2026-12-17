import 'dart:convert';
import 'dart:math';
import 'package:flutter/services.dart' show AssetBundle, rootBundle;
import 'package:http/http.dart' as http;
import '../models/puzzle.dart';

class PuzzleRepository {
  PuzzleRepository({AssetBundle? bundle, http.Client? client})
      : _bundle = bundle ?? rootBundle,
        _client = client ?? http.Client();

  final AssetBundle _bundle;
  final http.Client _client;
  final Random _random = Random();

  String _externalBaseUrl = '';
  PuzzleManifest? _manifest;
  final Map<String, List<Puzzle>> _shardCache = {};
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
      _puzzleIndex.clear();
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
    if (cached != null) return cached;

    final text = await _readJsonText(shard.file);
    final decoded = jsonDecode(text) as Map<String, dynamic>;
    final rawList = decoded['puzzles'] as List<dynamic>? ?? const [];
    final puzzles = rawList
        .map((row) => Puzzle.fromCompactTuple(row as List<dynamic>))
        .toList(growable: false);

    _shardCache[shard.id] = puzzles;
    for (final p in puzzles) {
      _puzzleIndex[p.id] = p;
    }
    return puzzles;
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

  Future<Puzzle?> pickAdaptivePuzzle({
    required int userRating,
    required Set<String> seenIds,
    String? excludeId,
  }) async {
    final manifest = await getManifest();
    if (manifest.shards.isEmpty) return null;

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
        return distA.compareTo(distB);
      });

    final pool = <Puzzle>[];
    for (var i = 0; i < sortedShards.length; i++) {
      final loaded = await loadShard(sortedShards[i]);
      pool.addAll(loaded);

      final unseenNear = pool
          .where((p) =>
              p.id != excludeId &&
              !seenIds.contains(p.id) &&
              (p.rating - userRating).abs() <= 220)
          .toList();
      if (unseenNear.length >= 3) {
        return _pickClosest(unseenNear, userRating);
      }
      if (i >= 1) {
        final unseenAny = pool
            .where((p) => p.id != excludeId && !seenIds.contains(p.id))
            .toList();
        if (unseenAny.isNotEmpty) {
          return _pickClosest(unseenAny, userRating);
        }
      }
    }

    final recycle = pool.where((p) => p.id != excludeId).toList();
    if (recycle.isNotEmpty) return _pickClosest(recycle, userRating);
    return pool.isEmpty ? null : pool.first;
  }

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

    final all = <Puzzle>[];
    for (final shard in matchingShards) {
      final loaded = await loadShard(shard);
      for (final p in loaded) {
        if (p.rating < filter.minRating || p.rating > filter.maxRating) continue;
        if (filter.themes.isNotEmpty &&
            !filter.themes.any((t) => p.themes.contains(t))) {
          continue;
        }
        all.add(p);
      }
    }

    if (all.isEmpty) return (puzzle: null, totalMatching: 0);

    final unseen = all
        .where((p) => p.id != excludeId && !seenIds.contains(p.id))
        .toList();
    if (unseen.isNotEmpty) {
      return (
        puzzle: unseen[_random.nextInt(unseen.length)],
        totalMatching: all.length,
      );
    }

    if (filter.unseenOnly) {
      return (puzzle: null, totalMatching: all.length);
    }

    final pool = all.where((p) => p.id != excludeId).toList();
    final picked =
        pool.isNotEmpty ? pool[_random.nextInt(pool.length)] : all.first;
    return (puzzle: picked, totalMatching: all.length);
  }

  Future<Puzzle?> getPuzzleById(String puzzleId, {int? ratingHint}) async {
    final cached = _puzzleIndex[puzzleId];
    if (cached != null) return cached;

    final manifest = await getManifest();
    final shards = List<ShardMetadata>.from(manifest.shards);
    if (ratingHint != null) {
      shards.sort((a, b) {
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

  Puzzle _pickClosest(List<Puzzle> candidates, int targetRating) {
    final sorted = List<Puzzle>.from(candidates)
      ..sort((a, b) =>
          (a.rating - targetRating).abs().compareTo((b.rating - targetRating).abs()));
    final topN = sorted.take(min(6, sorted.length)).toList();
    return topN[_random.nextInt(topN.length)];
  }
}
