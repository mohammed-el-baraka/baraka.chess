import 'dart:convert';
import 'dart:math';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/puzzle.dart';
import 'rating_service.dart';

const String kProgressStorageKey = 'barkok_chess_progress_v1';
const List<String> _legacyProgressStorageKeys = [
  'baraka_chess_progress_v2',
  'baraka_chess_progress_v1',
];
const int _maxHistoryEntries = 120;

class WeakThemeSummary {
  const WeakThemeSummary({
    required this.theme,
    required this.solved,
    required this.failed,
    required this.accuracy,
  });

  final String theme;
  final int solved;
  final int failed;
  final int accuracy;
}

class ProgressImportResult {
  const ProgressImportResult({this.progress, this.error});
  final UserProgress? progress;
  final String? error;
  bool get ok => progress != null;
}

class ProgressStorage {
  Future<UserProgress> load() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final raw = prefs.getString(kProgressStorageKey);
      if (raw != null && raw.isNotEmpty) {
        final result = validateImportedProgressJson(raw);
        return result.progress ?? const UserProgress();
      }
      for (final key in _legacyProgressStorageKeys) {
        final legacy = prefs.getString(key);
        if (legacy != null && legacy.isNotEmpty) {
          final result = validateImportedProgressJson(legacy);
          if (result.progress != null) {
            return result.progress!.copyWith(
              settings: result.progress!.settings.copyWith(
                boardTheme: BoardThemeId.forest,
              ),
            );
          }
        }
      }
      return const UserProgress();
    } catch (_) {
      return const UserProgress();
    }
  }

  Future<void> save(UserProgress progress) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(kProgressStorageKey, jsonEncode(progress.toJson()));
    } catch (_) {
      // Ignore restricted storage write errors
    }
  }
}

({UserProgress next, int ratingDelta}) recordPuzzleOutcome({
  required UserProgress prev,
  required Puzzle puzzle,
  required bool solved,
  required bool affectsRating,
  required bool firstTryClean,
  required bool fromMistakeMode,
}) {
  final now = DateTime.now().millisecondsSinceEpoch;
  var newRating = prev.rating;
  var newRd = prev.ratingDeviation;
  var ratingDelta = 0;

  if (affectsRating) {
    final calc = calculateRatingUpdate(
      userRating: prev.rating,
      userRd: prev.ratingDeviation,
      puzzleRating: puzzle.rating,
      solved: solved,
    );
    newRating = calc.newRating;
    newRd = calc.newRd;
    ratingDelta = calc.delta;
  }

  final nextThemeStats = Map<String, ThemeStat>.from(prev.themeStats);
  for (final theme in puzzle.themes) {
    final cur = nextThemeStats[theme] ?? const ThemeStat(solved: 0, failed: 0);
    nextThemeStats[theme] = ThemeStat(
      solved: cur.solved + (solved ? 1 : 0),
      failed: cur.failed + (solved ? 0 : 1),
    );
  }

  final nextSolvedIds = Map<String, SolvedRecord>.from(prev.solvedIds);
  final nextFailedIds = Map<String, int>.from(prev.failedIds);
  final nextQueue = List<MistakeItem>.from(prev.mistakeQueue);

  if (solved) {
    nextSolvedIds[puzzle.id] =
        SolvedRecord(solvedAt: now, firstTry: firstTryClean);
    if (firstTryClean || fromMistakeMode) {
      nextQueue.removeWhere((item) => item.puzzleId == puzzle.id);
    }
  } else {
    nextFailedIds[puzzle.id] = now;
    final idx = nextQueue.indexWhere((item) => item.puzzleId == puzzle.id);
    if (idx >= 0) {
      final existing = nextQueue[idx];
      nextQueue[idx] = MistakeItem(
        puzzleId: existing.puzzleId,
        rating: existing.rating,
        themes: existing.themes,
        missedAt: existing.missedAt,
        attempts: existing.attempts + 1,
        lastTriedAt: now,
      );
    } else {
      nextQueue.insert(
        0,
        MistakeItem(
          puzzleId: puzzle.id,
          rating: puzzle.rating,
          themes: puzzle.themes,
          missedAt: now,
          attempts: 1,
          lastTriedAt: now,
        ),
      );
    }
  }

  final nextStreak = solved ? prev.streak + 1 : 0;
  final nextBestStreak = max(prev.bestStreak, nextStreak);

  final nextHistory = List<RatingHistoryEntry>.from(prev.ratingHistory);
  if (affectsRating) {
    nextHistory.add(
      RatingHistoryEntry(
        timestamp: now,
        rating: newRating,
        delta: ratingDelta,
        puzzleId: puzzle.id,
        solved: solved,
      ),
    );
    if (nextHistory.length > _maxHistoryEntries) {
      nextHistory.removeRange(0, nextHistory.length - _maxHistoryEntries);
    }
  }

  return (
    ratingDelta: ratingDelta,
    next: prev.copyWith(
      rating: newRating,
      ratingDeviation: newRd,
      streak: nextStreak,
      bestStreak: nextBestStreak,
      totalSolved: prev.totalSolved + (solved ? 1 : 0),
      totalFailed: prev.totalFailed + (solved ? 0 : 1),
      solvedIds: nextSolvedIds,
      failedIds: nextFailedIds,
      mistakeQueue: nextQueue,
      themeStats: nextThemeStats,
      ratingHistory: nextHistory,
    ),
  );
}

List<WeakThemeSummary> getWeakestThemes(UserProgress progress,
    {int minSamples = 1}) {
  final list = <WeakThemeSummary>[];
  for (final entry in progress.themeStats.entries) {
    final s = entry.value;
    if (s.total >= minSamples && s.failed > 0) {
      list.add(
        WeakThemeSummary(
          theme: entry.key,
          solved: s.solved,
          failed: s.failed,
          accuracy: s.accuracy,
        ),
      );
    }
  }
  list.sort((a, b) {
    final accCmp = a.accuracy.compareTo(b.accuracy);
    if (accCmp != 0) return accCmp;
    return b.failed.compareTo(a.failed);
  });
  return list.take(6).toList(growable: false);
}

String exportProgressJson(UserProgress progress) {
  const encoder = JsonEncoder.withIndent('  ');
  return encoder.convert({
    'app': 'barkok.chess',
    'exportedAt': DateTime.now().toUtc().toIso8601String(),
    'progress': progress.toJson(),
  });
}

ProgressImportResult validateImportedProgressJson(String rawJson) {
  try {
    final decoded = jsonDecode(rawJson);
    if (decoded is! Map<String, dynamic>) {
      return const ProgressImportResult(
        error: 'Invalid JSON payload: expected an object.',
      );
    }
    final candidate = decoded['progress'] is Map<String, dynamic>
        ? decoded['progress'] as Map<String, dynamic>
        : decoded;

    final ratingRaw = candidate['rating'];
    if (ratingRaw != null && ratingRaw is! num) {
      return const ProgressImportResult(
        error: 'Invalid rating value in progress JSON.',
      );
    }

    final rating =
        ratingRaw is num ? ratingRaw.round().clamp(400, 3200) : 1200;
    final rdRaw = candidate['ratingDeviation'];
    final rd = rdRaw is num ? rdRaw.round().clamp(65, 220) : 180;

    final solvedIds = <String, SolvedRecord>{};
    if (candidate['solvedIds'] is Map<String, dynamic>) {
      (candidate['solvedIds'] as Map<String, dynamic>).forEach((k, v) {
        if (v is Map<String, dynamic>) {
          solvedIds[k] = SolvedRecord.fromJson(v);
        }
      });
    }

    final failedIds = <String, int>{};
    if (candidate['failedIds'] is Map<String, dynamic>) {
      (candidate['failedIds'] as Map<String, dynamic>).forEach((k, v) {
        if (v is num) failedIds[k] = v.toInt();
      });
    }

    final mistakeQueue = <MistakeItem>[];
    if (candidate['mistakeQueue'] is List<dynamic>) {
      for (final item in candidate['mistakeQueue'] as List<dynamic>) {
        if (item is Map<String, dynamic> &&
            item['puzzleId'] is String &&
            item['rating'] is num) {
          mistakeQueue.add(MistakeItem.fromJson(item));
        }
      }
    }

    final themeStats = <String, ThemeStat>{};
    if (candidate['themeStats'] is Map<String, dynamic>) {
      (candidate['themeStats'] as Map<String, dynamic>).forEach((k, v) {
        if (v is Map<String, dynamic>) {
          themeStats[k] = ThemeStat.fromJson(v);
        }
      });
    }

    final ratingHistory = <RatingHistoryEntry>[];
    if (candidate['ratingHistory'] is List<dynamic>) {
      for (final item in candidate['ratingHistory'] as List<dynamic>) {
        if (item is Map<String, dynamic>) {
          ratingHistory.add(RatingHistoryEntry.fromJson(item));
        }
      }
    }
    final trimmedHistory = ratingHistory.length > _maxHistoryEntries
        ? ratingHistory.sublist(ratingHistory.length - _maxHistoryEntries)
        : ratingHistory;

    final settings = UserSettings.fromJson(
      candidate['settings'] is Map<String, dynamic>
          ? candidate['settings'] as Map<String, dynamic>
          : null,
    );

    return ProgressImportResult(
      progress: UserProgress(
        version: 1,
        rating: rating,
        ratingDeviation: rd,
        streak: max(0, (candidate['streak'] as num?)?.toInt() ?? 0),
        bestStreak: max(0, (candidate['bestStreak'] as num?)?.toInt() ?? 0),
        totalSolved: max(0, (candidate['totalSolved'] as num?)?.toInt() ?? 0),
        totalFailed: max(0, (candidate['totalFailed'] as num?)?.toInt() ?? 0),
        solvedIds: solvedIds,
        failedIds: failedIds,
        mistakeQueue: mistakeQueue,
        themeStats: themeStats,
        ratingHistory: trimmedHistory,
        settings: settings,
      ),
    );
  } catch (_) {
    return const ProgressImportResult(
      error: 'Could not parse backup text as valid JSON.',
    );
  }
}
