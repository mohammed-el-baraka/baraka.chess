import type {
  AppThemeMode,
  BoardThemeId,
  MistakeItem,
  PieceThemeId,
  Puzzle,
  UserProgress,
  UserSettings,
} from '../types/puzzle';
import { detectDefaultLanguage, type AppLanguage } from './i18n';
import { calculateRatingUpdate } from './rating';

export const STORAGE_KEY = 'barkok_chess_progress_v1';
const LEGACY_KEYS = [
  'baraka_chess_progress_v3',
  'baraka_chess_progress_v2',
  'baraka_chess_progress_v1',
  'chessy_user_progress_v1',
];
const CURRENT_VERSION = 4;
const MAX_HISTORY_ENTRIES = 120;

export const DEFAULT_SETTINGS: UserSettings = {
  themeMode: 'dark',
  boardTheme: 'forest',
  pieceTheme: 'cburnett',
  language: detectDefaultLanguage(),
  soundEnabled: true,
  autoAdvance: false,
  showObjectiveHint: true,
  showCoordinates: true,
  customPuzzleBaseUrl: '',
};

export function createInitialProgress(): UserProgress {
  return {
    version: CURRENT_VERSION,
    rating: 1200,
    ratingDeviation: 180,
    streak: 0,
    bestStreak: 0,
    totalSolved: 0,
    totalFailed: 0,
    solvedIds: {},
    failedIds: {},
    mistakeQueue: [],
    themeStats: {},
    ratingHistory: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function loadProgress(): UserProgress {
  try {
    const currentRaw = localStorage.getItem(STORAGE_KEY);
    if (currentRaw) {
      const validated = validateImportedProgress(JSON.parse(currentRaw));
      return validated.ok ? validated.data : createInitialProgress();
    }

    // Migrate progress from previous versions while upgrading the default
    // board palette to the new baraka.chess Forest Green (#EDF3E8 / #4B8062) theme.
    for (const legacyKey of LEGACY_KEYS) {
      const legacyRaw = localStorage.getItem(legacyKey);
      if (!legacyRaw) continue;
      const validated = validateImportedProgress(JSON.parse(legacyRaw));
      if (validated.ok) {
        return {
          ...validated.data,
          settings: {
            ...validated.data.settings,
            boardTheme: 'forest',
          },
        };
      }
    }

    return createInitialProgress();
  } catch {
    return createInitialProgress();
  }
}

export function saveProgress(progress: UserProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore quota errors in restricted storage modes
  }
}

export function recordPuzzleOutcome(
  prev: UserProgress,
  puzzle: Puzzle,
  outcome: {
    solved: boolean;
    affectsRating: boolean;
    firstTryClean: boolean;
    fromMistakeMode: boolean;
  },
): { next: UserProgress; ratingDelta: number } {
  const now = Date.now();
  let newRating = prev.rating;
  let newRd = prev.ratingDeviation;
  let ratingDelta = 0;

  if (outcome.affectsRating) {
    const calc = calculateRatingUpdate(prev.rating, prev.ratingDeviation, puzzle.rating, outcome.solved);
    newRating = calc.newRating;
    newRd = calc.newRd;
    ratingDelta = calc.delta;
  }

  const nextThemeStats = { ...prev.themeStats };
  for (const theme of puzzle.themes) {
    const cur = nextThemeStats[theme] ?? { solved: 0, failed: 0 };
    nextThemeStats[theme] = {
      solved: cur.solved + (outcome.solved ? 1 : 0),
      failed: cur.failed + (outcome.solved ? 0 : 1),
    };
  }

  const nextSolvedIds = { ...prev.solvedIds };
  const nextFailedIds = { ...prev.failedIds };
  let nextMistakeQueue: MistakeItem[] = [...prev.mistakeQueue];

  if (outcome.solved) {
    nextSolvedIds[puzzle.id] = {
      solvedAt: now,
      firstTry: outcome.firstTryClean,
    };
    // Remove from mistake queue when solved cleanly on first try
    if (outcome.firstTryClean || outcome.fromMistakeMode) {
      nextMistakeQueue = nextMistakeQueue.filter((item) => item.puzzleId !== puzzle.id);
    }
  } else {
    nextFailedIds[puzzle.id] = now;
    const existingIdx = nextMistakeQueue.findIndex((item) => item.puzzleId === puzzle.id);
    if (existingIdx >= 0) {
      const existing = nextMistakeQueue[existingIdx];
      nextMistakeQueue[existingIdx] = {
        ...existing,
        attempts: existing.attempts + 1,
        lastTriedAt: now,
      };
    } else {
      nextMistakeQueue.unshift({
        puzzleId: puzzle.id,
        rating: puzzle.rating,
        themes: puzzle.themes,
        missedAt: now,
        attempts: 1,
        lastTriedAt: now,
      });
    }
  }

  const nextStreak = outcome.solved ? prev.streak + 1 : 0;
  const nextBestStreak = Math.max(prev.bestStreak, nextStreak);

  const nextHistory = outcome.affectsRating
    ? [
        ...prev.ratingHistory,
        {
          timestamp: now,
          rating: newRating,
          delta: ratingDelta,
          puzzleId: puzzle.id,
          result: outcome.solved ? ('solved' as const) : ('failed' as const),
        },
      ].slice(-MAX_HISTORY_ENTRIES)
    : prev.ratingHistory;

  return {
    ratingDelta,
    next: {
      ...prev,
      rating: newRating,
      ratingDeviation: newRd,
      streak: nextStreak,
      bestStreak: nextBestStreak,
      totalSolved: prev.totalSolved + (outcome.solved ? 1 : 0),
      totalFailed: prev.totalFailed + (outcome.solved ? 0 : 1),
      solvedIds: nextSolvedIds,
      failedIds: nextFailedIds,
      mistakeQueue: nextMistakeQueue,
      themeStats: nextThemeStats,
      ratingHistory: nextHistory,
    },
  };
}

export function getWeakestThemes(
  progress: UserProgress,
  minSamples = 1,
): Array<{ theme: string; solved: number; failed: number; accuracy: number }> {
  return Object.entries(progress.themeStats)
    .map(([theme, stat]) => {
      const total = stat.solved + stat.failed;
      const accuracy = total > 0 ? Math.round((stat.solved / total) * 100) : 0;
      return { theme, solved: stat.solved, failed: stat.failed, accuracy, total };
    })
    .filter((item) => item.total >= minSamples && item.failed > 0)
    .sort((a, b) => a.accuracy - b.accuracy || b.failed - a.failed)
    .slice(0, 6)
    .map(({ theme, solved, failed, accuracy }) => ({ theme, solved, failed, accuracy }));
}

export function exportProgressJson(progress: UserProgress): string {
  return JSON.stringify(
    {
      app: 'barkok.chess',
      exportedAt: new Date().toISOString(),
      progress,
    },
    null,
    2,
  );
}

const VALID_BOARD_THEMES = new Set<BoardThemeId>([
  'forest',
  'walnut',
  'slate',
  'amethyst',
  'marble',
  'obsidian',
]);
const VALID_PIECE_THEMES = new Set<PieceThemeId>(['cburnett', 'contrast', 'warm', 'emerald']);
const VALID_THEME_MODES = new Set<AppThemeMode>(['dark', 'light']);
const VALID_LANGUAGES = new Set<AppLanguage>(['en', 'fr', 'ar']);

export function validateImportedProgress(
  raw: unknown,
): { ok: true; data: UserProgress } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Invalid JSON payload: expected an object.' };
  }

  // Support both wrapped export format { app: 'chessy', progress: {...} } and direct UserProgress
  const root = raw as Record<string, unknown>;
  const candidate =
    root.progress && typeof root.progress === 'object'
      ? (root.progress as Record<string, unknown>)
      : root;

  const base = createInitialProgress();

  const rating =
    typeof candidate.rating === 'number' && Number.isFinite(candidate.rating)
      ? Math.max(400, Math.min(3200, Math.round(candidate.rating)))
      : base.rating;

  const ratingDeviation =
    typeof candidate.ratingDeviation === 'number' && Number.isFinite(candidate.ratingDeviation)
      ? Math.max(65, Math.min(220, Math.round(candidate.ratingDeviation)))
      : base.ratingDeviation;

  const rawSettings = (candidate.settings && typeof candidate.settings === 'object'
    ? candidate.settings
    : {}) as Record<string, unknown>;

  const settings: UserSettings = {
    themeMode: VALID_THEME_MODES.has(rawSettings.themeMode as AppThemeMode)
      ? (rawSettings.themeMode as AppThemeMode)
      : base.settings.themeMode,
    boardTheme: VALID_BOARD_THEMES.has(rawSettings.boardTheme as BoardThemeId)
      ? (rawSettings.boardTheme as BoardThemeId)
      : base.settings.boardTheme,
    pieceTheme: VALID_PIECE_THEMES.has(rawSettings.pieceTheme as PieceThemeId)
      ? (rawSettings.pieceTheme as PieceThemeId)
      : base.settings.pieceTheme,
    language: VALID_LANGUAGES.has(rawSettings.language as AppLanguage)
      ? (rawSettings.language as AppLanguage)
      : base.settings.language,
    soundEnabled:
      typeof rawSettings.soundEnabled === 'boolean'
        ? rawSettings.soundEnabled
        : base.settings.soundEnabled,
    autoAdvance:
      typeof rawSettings.autoAdvance === 'boolean'
        ? rawSettings.autoAdvance
        : base.settings.autoAdvance,
    showObjectiveHint:
      typeof rawSettings.showObjectiveHint === 'boolean'
        ? rawSettings.showObjectiveHint
        : base.settings.showObjectiveHint,
    showCoordinates:
      typeof rawSettings.showCoordinates === 'boolean'
        ? rawSettings.showCoordinates
        : base.settings.showCoordinates,
    customPuzzleBaseUrl:
      typeof rawSettings.customPuzzleBaseUrl === 'string'
        ? rawSettings.customPuzzleBaseUrl.trim()
        : base.settings.customPuzzleBaseUrl,
  };

  if (
    candidate.rating !== undefined &&
    (typeof candidate.rating !== 'number' || Number.isNaN(candidate.rating))
  ) {
    return { ok: false, error: 'Invalid rating value in progress JSON.' };
  }

  const mistakeQueue: MistakeItem[] = Array.isArray(candidate.mistakeQueue)
    ? candidate.mistakeQueue
        .filter((m): m is MistakeItem => {
          if (!m || typeof m !== 'object') return false;
          const item = m as Record<string, unknown>;
          return typeof item.puzzleId === 'string' && typeof item.rating === 'number';
        })
        .map((m) => ({
          puzzleId: m.puzzleId,
          rating: m.rating,
          themes: Array.isArray(m.themes) ? m.themes.filter((t) => typeof t === 'string') : [],
          missedAt: typeof m.missedAt === 'number' ? m.missedAt : Date.now(),
          attempts: typeof m.attempts === 'number' ? m.attempts : 1,
          lastTriedAt: typeof m.lastTriedAt === 'number' ? m.lastTriedAt : Date.now(),
        }))
    : [];

  const themeStats: UserProgress['themeStats'] = {};
  if (candidate.themeStats && typeof candidate.themeStats === 'object') {
    for (const [k, v] of Object.entries(candidate.themeStats as Record<string, unknown>)) {
      if (v && typeof v === 'object') {
        const s = v as Record<string, unknown>;
        if (typeof s.solved === 'number' && typeof s.failed === 'number') {
          themeStats[k] = { solved: Math.max(0, s.solved), failed: Math.max(0, s.failed) };
        }
      }
    }
  }

  const ratingHistory: UserProgress['ratingHistory'] = Array.isArray(candidate.ratingHistory)
    ? candidate.ratingHistory
        .filter((h) => h && typeof h === 'object')
        .map((h) => {
          const e = h as Record<string, unknown>;
          return {
            timestamp: typeof e.timestamp === 'number' ? e.timestamp : Date.now(),
            rating: typeof e.rating === 'number' ? e.rating : rating,
            delta: typeof e.delta === 'number' ? e.delta : 0,
            puzzleId: typeof e.puzzleId === 'string' ? e.puzzleId : '',
            result: e.result === 'failed' ? ('failed' as const) : ('solved' as const),
          };
        })
        .slice(-MAX_HISTORY_ENTRIES)
    : [];

  const solvedIds: UserProgress['solvedIds'] = {};
  if (candidate.solvedIds && typeof candidate.solvedIds === 'object') {
    for (const [k, v] of Object.entries(candidate.solvedIds as Record<string, unknown>)) {
      if (v && typeof v === 'object') {
        const s = v as Record<string, unknown>;
        solvedIds[k] = {
          solvedAt: typeof s.solvedAt === 'number' ? s.solvedAt : Date.now(),
          firstTry: Boolean(s.firstTry),
        };
      }
    }
  }

  const failedIds: UserProgress['failedIds'] = {};
  if (candidate.failedIds && typeof candidate.failedIds === 'object') {
    for (const [k, v] of Object.entries(candidate.failedIds as Record<string, unknown>)) {
      if (typeof v === 'number') failedIds[k] = v;
    }
  }

  return {
    ok: true,
    data: {
      version: CURRENT_VERSION,
      rating,
      ratingDeviation,
      streak: typeof candidate.streak === 'number' ? Math.max(0, candidate.streak) : 0,
      bestStreak: typeof candidate.bestStreak === 'number' ? Math.max(0, candidate.bestStreak) : 0,
      totalSolved:
        typeof candidate.totalSolved === 'number' ? Math.max(0, candidate.totalSolved) : 0,
      totalFailed:
        typeof candidate.totalFailed === 'number' ? Math.max(0, candidate.totalFailed) : 0,
      solvedIds,
      failedIds,
      mistakeQueue,
      themeStats,
      ratingHistory,
      settings,
    },
  };
}
