import 'dart:convert';
import 'package:dartchess/dartchess.dart';
import '../l10n/app_strings.dart';

enum TrainingMode { rated, custom, mistakes }

enum PuzzleStatus {
  loading,
  setup,
  solving,
  opponentReply,
  wrong,
  solved,
  revealed,
}

enum BoardThemeId { forest, walnut, slate, amethyst, marble, obsidian }

enum PieceThemeId { cburnett, merida, staunty, maestro, alpha, horsey }

enum AppThemePreference { dark, light }

class Puzzle {
  const Puzzle({
    required this.id,
    required this.fen,
    required this.moves,
    required this.rating,
    required this.rd,
    required this.popularity,
    required this.themes,
    required this.openingTags,
    this.gameUrl,
  });

  final String id;
  final String fen;
  final List<String> moves;
  final int rating;
  final int rd;
  final int popularity;
  final List<String> themes;
  final List<String> openingTags;
  final String? gameUrl;

  factory Puzzle.fromCompactTuple(List<dynamic> tuple) {
    final movesRaw = (tuple[2] as String? ?? '').trim();
    final rawGame = tuple.length > 8 && tuple[8] is String ? tuple[8] as String : '';
    return Puzzle(
      id: tuple[0] as String,
      fen: tuple[1] as String,
      moves: movesRaw.isEmpty ? const [] : movesRaw.split(RegExp(r'\s+')),
      rating: (tuple[3] as num).toInt(),
      rd: tuple.length > 4 && tuple[4] != null ? (tuple[4] as num).toInt() : 75,
      popularity:
          tuple.length > 5 && tuple[5] != null ? (tuple[5] as num).toInt() : 95,
      themes: tuple.length > 6 && tuple[6] is List
          ? (tuple[6] as List).map((e) => e.toString()).toList(growable: false)
          : const [],
      openingTags: tuple.length > 7 && tuple[7] is List
          ? (tuple[7] as List).map((e) => e.toString()).toList(growable: false)
          : const [],
      gameUrl: expandCompactGameRef(rawGame),
    );
  }
}

String? expandCompactGameRef(String? raw) {
  if (raw == null || raw.isEmpty) return null;
  if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
  return 'https://lichess.org/${raw.replaceFirst('/b#', '/black#')}';
}

/// Pure top-level shard decoder safe to run inside a background `Isolate.run`
/// so JSON decoding & hydration never block 60fps UI frames on low-end Android phones.
List<Puzzle> decodeShardJsonText(String rawJson) {
  final decoded = jsonDecode(rawJson) as Map<String, dynamic>;
  final version = (decoded['version'] as num?)?.toInt() ?? 1;

  if (version == 2 && decoded['packed'] is String) {
    final packed = decoded['packed'] as String;
    if (packed.isEmpty) return const [];

    final themeTable = (decoded['themeTable'] as List<dynamic>? ?? const [])
        .map((e) => e.toString())
        .toList(growable: false);
    final openingTable = (decoded['openingTable'] as List<dynamic>? ?? const [])
        .map((e) => e.toString())
        .toList(growable: false);

    final lines = packed.split('\n');
    final out = <Puzzle>[];
    for (var i = 0; i < lines.length; i++) {
      final line = lines[i];
      if (line.isEmpty) continue;
      final parts = line.split('|');
      if (parts.length < 4) continue;

      final id = parts[0];
      final fen = parts[1];
      final moves = parts[2].isEmpty ? const <String>[] : parts[2].split(' ');
      final rating = int.tryParse(parts[3]) ?? 1200;
      final themeCsv = parts.length > 4 ? parts[4] : '';
      final openingCsv = parts.length > 5 ? parts[5] : '';
      final gameRef = parts.length > 6 ? parts[6] : '';

      List<String> themes = const [];
      if (themeCsv.isNotEmpty) {
        final idxs = themeCsv.split(',');
        final mapped = <String>[];
        for (var j = 0; j < idxs.length; j++) {
          final parsed = int.tryParse(idxs[j], radix: 36);
          if (parsed != null && parsed >= 0 && parsed < themeTable.length) {
            // Reuses interned String reference from themeTable (zero extra string alloc)
            mapped.add(themeTable[parsed]);
          }
        }
        themes = List<String>.unmodifiable(mapped);
      }

      List<String> openingTags = const [];
      if (openingCsv.isNotEmpty) {
        final idxs = openingCsv.split(',');
        final mapped = <String>[];
        for (var j = 0; j < idxs.length; j++) {
          final parsed = int.tryParse(idxs[j], radix: 36);
          if (parsed != null && parsed >= 0 && parsed < openingTable.length) {
            mapped.add(openingTable[parsed]);
          }
        }
        openingTags = List<String>.unmodifiable(mapped);
      }

      out.add(
        Puzzle(
          id: id,
          fen: fen,
          moves: moves,
          rating: rating,
          rd: 75,
          popularity: 95,
          themes: themes,
          openingTags: openingTags,
          gameUrl: expandCompactGameRef(gameRef),
        ),
      );
    }
    return List<Puzzle>.unmodifiable(out);
  }

  final rawList = decoded['puzzles'] as List<dynamic>? ?? const [];
  return rawList
      .map((row) => Puzzle.fromCompactTuple(row as List<dynamic>))
      .toList(growable: false);
}

class ShardMetadata {
  const ShardMetadata({
    required this.id,
    required this.file,
    required this.bandMin,
    required this.bandMax,
    required this.minRating,
    required this.maxRating,
    required this.count,
    required this.themes,
  });

  final String id;
  final String file;
  final int bandMin;
  final int bandMax;
  final int minRating;
  final int maxRating;
  final int count;
  final Map<String, int> themes;

  factory ShardMetadata.fromJson(Map<String, dynamic> json) {
    final rawThemes = json['themes'] as Map<String, dynamic>? ?? const {};
    return ShardMetadata(
      id: json['id'] as String,
      file: json['file'] as String,
      bandMin: (json['bandMin'] as num).toInt(),
      bandMax: (json['bandMax'] as num).toInt(),
      minRating: (json['minRating'] as num).toInt(),
      maxRating: (json['maxRating'] as num).toInt(),
      count: (json['count'] as num).toInt(),
      themes: rawThemes.map((k, v) => MapEntry(k, (v as num).toInt())),
    );
  }
}

class PuzzleManifest {
  const PuzzleManifest({
    required this.version,
    required this.generatedAt,
    required this.source,
    required this.totalPuzzles,
    required this.ratingMin,
    required this.ratingMax,
    required this.themes,
    required this.shards,
  });

  final int version;
  final String generatedAt;
  final String source;
  final int totalPuzzles;
  final int ratingMin;
  final int ratingMax;
  final Map<String, int> themes;
  final List<ShardMetadata> shards;

  factory PuzzleManifest.fromJson(Map<String, dynamic> json) {
    final rawThemes = json['themes'] as Map<String, dynamic>? ?? const {};
    final rawShards = json['shards'] as List<dynamic>? ?? const [];
    return PuzzleManifest(
      version: (json['version'] as num?)?.toInt() ?? 1,
      generatedAt: json['generatedAt'] as String? ?? '',
      source: json['source'] as String? ?? 'baraka.chess Starter Dataset',
      totalPuzzles: (json['totalPuzzles'] as num?)?.toInt() ?? 0,
      ratingMin: (json['ratingMin'] as num?)?.toInt() ?? 600,
      ratingMax: (json['ratingMax'] as num?)?.toInt() ?? 2400,
      themes: rawThemes.map((k, v) => MapEntry(k, (v as num).toInt())),
      shards: rawShards
          .map((e) => ShardMetadata.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }
}

class PlyNode {
  const PlyNode({
    required this.ply,
    required this.fen,
    this.uci,
    this.san,
    this.move,
    this.isCheck = false,
    this.isCheckmate = false,
    this.isCapture = false,
    this.kingSquareInCheck,
  });

  final int ply;
  final String fen;
  final String? uci;
  final String? san;
  final NormalMove? move;
  final bool isCheck;
  final bool isCheckmate;
  final bool isCapture;
  final Square? kingSquareInCheck;
}

class FilterOptions {
  const FilterOptions({
    this.themes = const [],
    this.minRating = 600,
    this.maxRating = 2400,
    this.unseenOnly = false,
  });

  final List<String> themes;
  final int minRating;
  final int maxRating;
  final bool unseenOnly;

  FilterOptions copyWith({
    List<String>? themes,
    int? minRating,
    int? maxRating,
    bool? unseenOnly,
  }) {
    return FilterOptions(
      themes: themes ?? this.themes,
      minRating: minRating ?? this.minRating,
      maxRating: maxRating ?? this.maxRating,
      unseenOnly: unseenOnly ?? this.unseenOnly,
    );
  }
}

class UserSettings {
  const UserSettings({
    this.themeMode = AppThemePreference.dark,
    this.boardTheme = BoardThemeId.forest,
    this.pieceTheme = PieceThemeId.cburnett,
    this.soundEnabled = true,
    this.hapticsEnabled = true,
    this.autoAdvance = false,
    this.showObjectiveHint = true,
    this.showCoordinates = true,
    this.notificationsEnabled = true,
    this.language,
    this.adFreeUntilMs = 0,
    this.customPuzzleBaseUrl = '',
  });

  final AppThemePreference themeMode;
  final BoardThemeId boardTheme;
  final PieceThemeId pieceTheme;
  final bool soundEnabled;
  final bool hapticsEnabled;
  final bool autoAdvance;
  final bool showObjectiveHint;
  final bool showCoordinates;
  final bool notificationsEnabled;
  final AppLanguage? language;
  final int adFreeUntilMs;
  final String customPuzzleBaseUrl;

  AppLanguage get effectiveLanguage =>
      language ?? AppLanguageX.detectSystemDefault();

  bool get isAdFreeActive =>
      adFreeUntilMs > DateTime.now().millisecondsSinceEpoch;

  UserSettings copyWith({
    AppThemePreference? themeMode,
    BoardThemeId? boardTheme,
    PieceThemeId? pieceTheme,
    bool? soundEnabled,
    bool? hapticsEnabled,
    bool? autoAdvance,
    bool? showObjectiveHint,
    bool? showCoordinates,
    bool? notificationsEnabled,
    AppLanguage? language,
    int? adFreeUntilMs,
    String? customPuzzleBaseUrl,
  }) {
    return UserSettings(
      themeMode: themeMode ?? this.themeMode,
      boardTheme: boardTheme ?? this.boardTheme,
      pieceTheme: pieceTheme ?? this.pieceTheme,
      soundEnabled: soundEnabled ?? this.soundEnabled,
      hapticsEnabled: hapticsEnabled ?? this.hapticsEnabled,
      autoAdvance: autoAdvance ?? this.autoAdvance,
      showObjectiveHint: showObjectiveHint ?? this.showObjectiveHint,
      showCoordinates: showCoordinates ?? this.showCoordinates,
      notificationsEnabled: notificationsEnabled ?? this.notificationsEnabled,
      language: language ?? this.language,
      adFreeUntilMs: adFreeUntilMs ?? this.adFreeUntilMs,
      customPuzzleBaseUrl: customPuzzleBaseUrl ?? this.customPuzzleBaseUrl,
    );
  }

  Map<String, dynamic> toJson() => {
        'themeMode': themeMode.name,
        'boardTheme': boardTheme.name,
        'pieceTheme': pieceTheme.name,
        'soundEnabled': soundEnabled,
        'hapticsEnabled': hapticsEnabled,
        'autoAdvance': autoAdvance,
        'showObjectiveHint': showObjectiveHint,
        'showCoordinates': showCoordinates,
        'notificationsEnabled': notificationsEnabled,
        'language': effectiveLanguage.code,
        'adFreeUntilMs': adFreeUntilMs,
        'customPuzzleBaseUrl': customPuzzleBaseUrl,
      };

  factory UserSettings.fromJson(Map<String, dynamic>? json) {
    if (json == null) return const UserSettings();
    return UserSettings(
      themeMode: AppThemePreference.values.firstWhere(
        (e) => e.name == json['themeMode'],
        orElse: () => AppThemePreference.dark,
      ),
      boardTheme: BoardThemeId.values.firstWhere(
        (e) => e.name == json['boardTheme'],
        orElse: () => BoardThemeId.forest,
      ),
      pieceTheme: PieceThemeId.values.firstWhere(
        (e) => e.name == json['pieceTheme'],
        orElse: () => PieceThemeId.cburnett,
      ),
      soundEnabled: json['soundEnabled'] is bool ? json['soundEnabled'] as bool : true,
      hapticsEnabled: json['hapticsEnabled'] is bool ? json['hapticsEnabled'] as bool : true,
      autoAdvance: json['autoAdvance'] is bool ? json['autoAdvance'] as bool : false,
      showObjectiveHint:
          json['showObjectiveHint'] is bool ? json['showObjectiveHint'] as bool : true,
      showCoordinates:
          json['showCoordinates'] is bool ? json['showCoordinates'] as bool : true,
      notificationsEnabled: json['notificationsEnabled'] is bool
          ? json['notificationsEnabled'] as bool
          : true,
      language: json['language'] is String
          ? AppLanguageX.fromCode(json['language'] as String)
          : null,
      adFreeUntilMs:
          json['adFreeUntilMs'] is num ? (json['adFreeUntilMs'] as num).toInt() : 0,
      customPuzzleBaseUrl: json['customPuzzleBaseUrl'] is String
          ? (json['customPuzzleBaseUrl'] as String).trim()
          : '',
    );
  }
}

class ThemeStat {
  const ThemeStat({required this.solved, required this.failed});

  final int solved;
  final int failed;

  int get total => solved + failed;
  int get accuracy => total > 0 ? ((solved / total) * 100).round() : 0;

  Map<String, dynamic> toJson() => {'solved': solved, 'failed': failed};

  factory ThemeStat.fromJson(Map<String, dynamic> json) => ThemeStat(
        solved: (json['solved'] as num?)?.toInt() ?? 0,
        failed: (json['failed'] as num?)?.toInt() ?? 0,
      );
}

class MistakeItem {
  const MistakeItem({
    required this.puzzleId,
    required this.rating,
    required this.themes,
    required this.missedAt,
    required this.attempts,
    required this.lastTriedAt,
  });

  final String puzzleId;
  final int rating;
  final List<String> themes;
  final int missedAt;
  final int attempts;
  final int lastTriedAt;

  Map<String, dynamic> toJson() => {
        'puzzleId': puzzleId,
        'rating': rating,
        'themes': themes,
        'missedAt': missedAt,
        'attempts': attempts,
        'lastTriedAt': lastTriedAt,
      };

  factory MistakeItem.fromJson(Map<String, dynamic> json) => MistakeItem(
        puzzleId: json['puzzleId'] as String,
        rating: (json['rating'] as num).toInt(),
        themes: (json['themes'] as List<dynamic>? ?? const [])
            .map((e) => e.toString())
            .toList(),
        missedAt: (json['missedAt'] as num?)?.toInt() ??
            DateTime.now().millisecondsSinceEpoch,
        attempts: (json['attempts'] as num?)?.toInt() ?? 1,
        lastTriedAt: (json['lastTriedAt'] as num?)?.toInt() ??
            DateTime.now().millisecondsSinceEpoch,
      );
}

class RatingHistoryEntry {
  const RatingHistoryEntry({
    required this.timestamp,
    required this.rating,
    required this.delta,
    required this.puzzleId,
    required this.solved,
  });

  final int timestamp;
  final int rating;
  final int delta;
  final String puzzleId;
  final bool solved;

  Map<String, dynamic> toJson() => {
        'timestamp': timestamp,
        'rating': rating,
        'delta': delta,
        'puzzleId': puzzleId,
        'result': solved ? 'solved' : 'failed',
      };

  factory RatingHistoryEntry.fromJson(Map<String, dynamic> json) =>
      RatingHistoryEntry(
        timestamp: (json['timestamp'] as num?)?.toInt() ??
            DateTime.now().millisecondsSinceEpoch,
        rating: (json['rating'] as num?)?.toInt() ?? 1200,
        delta: (json['delta'] as num?)?.toInt() ?? 0,
        puzzleId: json['puzzleId'] as String? ?? '',
        solved: json['result'] != 'failed',
      );
}

class SolvedRecord {
  const SolvedRecord({required this.solvedAt, required this.firstTry});

  final int solvedAt;
  final bool firstTry;

  Map<String, dynamic> toJson() => {'solvedAt': solvedAt, 'firstTry': firstTry};

  factory SolvedRecord.fromJson(Map<String, dynamic> json) => SolvedRecord(
        solvedAt: (json['solvedAt'] as num?)?.toInt() ??
            DateTime.now().millisecondsSinceEpoch,
        firstTry: json['firstTry'] == true,
      );
}

class UserProgress {
  const UserProgress({
    this.version = 1,
    this.rating = 1200,
    this.ratingDeviation = 180,
    this.streak = 0,
    this.bestStreak = 0,
    this.totalSolved = 0,
    this.totalFailed = 0,
    this.solvedIds = const {},
    this.failedIds = const {},
    this.mistakeQueue = const [],
    this.themeStats = const {},
    this.ratingHistory = const [],
    this.settings = const UserSettings(),
  });

  final int version;
  final int rating;
  final int ratingDeviation;
  final int streak;
  final int bestStreak;
  final int totalSolved;
  final int totalFailed;
  final Map<String, SolvedRecord> solvedIds;
  final Map<String, int> failedIds;
  final List<MistakeItem> mistakeQueue;
  final Map<String, ThemeStat> themeStats;
  final List<RatingHistoryEntry> ratingHistory;
  final UserSettings settings;

  UserProgress copyWith({
    int? rating,
    int? ratingDeviation,
    int? streak,
    int? bestStreak,
    int? totalSolved,
    int? totalFailed,
    Map<String, SolvedRecord>? solvedIds,
    Map<String, int>? failedIds,
    List<MistakeItem>? mistakeQueue,
    Map<String, ThemeStat>? themeStats,
    List<RatingHistoryEntry>? ratingHistory,
    UserSettings? settings,
  }) {
    return UserProgress(
      version: version,
      rating: rating ?? this.rating,
      ratingDeviation: ratingDeviation ?? this.ratingDeviation,
      streak: streak ?? this.streak,
      bestStreak: bestStreak ?? this.bestStreak,
      totalSolved: totalSolved ?? this.totalSolved,
      totalFailed: totalFailed ?? this.totalFailed,
      solvedIds: solvedIds ?? this.solvedIds,
      failedIds: failedIds ?? this.failedIds,
      mistakeQueue: mistakeQueue ?? this.mistakeQueue,
      themeStats: themeStats ?? this.themeStats,
      ratingHistory: ratingHistory ?? this.ratingHistory,
      settings: settings ?? this.settings,
    );
  }

  Map<String, dynamic> toJson() => {
        'version': version,
        'rating': rating,
        'ratingDeviation': ratingDeviation,
        'streak': streak,
        'bestStreak': bestStreak,
        'totalSolved': totalSolved,
        'totalFailed': totalFailed,
        'solvedIds': solvedIds.map((k, v) => MapEntry(k, v.toJson())),
        'failedIds': failedIds,
        'mistakeQueue': mistakeQueue.map((e) => e.toJson()).toList(),
        'themeStats': themeStats.map((k, v) => MapEntry(k, v.toJson())),
        'ratingHistory': ratingHistory.map((e) => e.toJson()).toList(),
        'settings': settings.toJson(),
      };
}
