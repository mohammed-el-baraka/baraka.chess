import type { AppLanguage } from '../lib/i18n';

export type SideColor = 'white' | 'black';

export interface Puzzle {
  id: string;
  fen: string;
  moves: string[];
  rating: number;
  rd: number;
  popularity: number;
  themes: string[];
  openingTags: string[];
  gameUrl?: string;
}

export type CompactPuzzleTuple = [
  string, // id
  string, // fen
  string, // space-separated UCI moves
  number, // rating
  number, // rd
  number, // popularity
  string[], // themes
  string[], // openingTags
  string?, // optional gameUrl
];

export interface ShardMetadata {
  id: string;
  file: string;
  bandMin: number;
  bandMax: number;
  minRating: number;
  maxRating: number;
  count: number;
  themes: Record<string, number>;
}

export interface PuzzleManifest {
  version: number;
  generatedAt: string;
  source: string;
  totalPuzzles: number;
  ratingMin: number;
  ratingMax: number;
  themes: Record<string, number>;
  shards: ShardMetadata[];
}

export interface ShardFile {
  version: number;
  id: string;
  bandMin: number;
  bandMax: number;
  minRating: number;
  maxRating: number;
  count: number;
  // v1 legacy tuple format
  fields?: string[];
  puzzles?: CompactPuzzleTuple[];
  // v2 ultra-compact dictionary-packed format
  themeTable?: string[];
  openingTable?: string[];
  packed?: string;
}

export type TrainingMode = 'rated' | 'custom' | 'mistakes';

export type PuzzleStatus =
  | 'loading'
  | 'setup' // waiting to auto-play opponent's setup move
  | 'solving' // player's turn to find move
  | 'opponent_reply' // waiting to auto-play opponent's reply
  | 'wrong' // brief feedback after wrong move before auto-reverting
  | 'solved' // puzzle completed successfully
  | 'revealed'; // user revealed the full solution

export interface FilterOptions {
  themes: string[];
  minRating: number;
  maxRating: number;
  unseenOnly: boolean;
}

export type BoardThemeId = 'forest' | 'walnut' | 'slate' | 'amethyst' | 'marble' | 'obsidian';
export type PieceThemeId = 'cburnett' | 'contrast' | 'warm' | 'emerald';
export type AppThemeMode = 'dark' | 'light';

export interface UserSettings {
  themeMode: AppThemeMode;
  boardTheme: BoardThemeId;
  pieceTheme: PieceThemeId;
  language: AppLanguage;
  soundEnabled: boolean;
  autoAdvance: boolean;
  showObjectiveHint: boolean;
  showCoordinates: boolean;
  customPuzzleBaseUrl: string;
}

export interface ThemeStat {
  solved: number;
  failed: number;
}

export interface MistakeItem {
  puzzleId: string;
  rating: number;
  themes: string[];
  missedAt: number;
  attempts: number;
  lastTriedAt: number;
}

export interface RatingHistoryEntry {
  timestamp: number;
  rating: number;
  delta: number;
  puzzleId: string;
  result: 'solved' | 'failed';
}

export interface SolvedRecord {
  solvedAt: number;
  firstTry: boolean;
}

export interface UserProgress {
  version: number;
  rating: number;
  ratingDeviation: number;
  streak: number;
  bestStreak: number;
  totalSolved: number;
  totalFailed: number;
  solvedIds: Record<string, SolvedRecord>;
  failedIds: Record<string, number>;
  mistakeQueue: MistakeItem[];
  themeStats: Record<string, ThemeStat>;
  ratingHistory: RatingHistoryEntry[];
  settings: UserSettings;
}

export interface PlyNode {
  ply: number; // 0 = initial FEN, 1 = after setup move, 2 = after player's 1st move, ...
  fen: string;
  uci?: string;
  san?: string;
  from?: string;
  to?: string;
  color?: 'w' | 'b';
  isCheck: boolean;
  isCheckmate: boolean;
  isCapture: boolean;
}
