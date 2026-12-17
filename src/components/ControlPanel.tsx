import { useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Eye,
  FlipVertical2,
  Lightbulb,
  Microscope,
  RotateCcw,
  SlidersHorizontal,
  Undo2,
} from 'lucide-react';
import type {
  FilterOptions,
  PlyNode,
  Puzzle,
  PuzzleStatus,
  SideColor,
  TrainingMode,
  UserProgress,
} from '../types/puzzle';
import type { AnalysisMove, FeedbackState } from '../hooks/usePuzzleSession';
import { formatOpeningTag, getObjectiveText, getThemeLabel } from '../data/themes';
import { getLichessAnalysisUrl } from '../lib/chessEngine';

interface ControlPanelProps {
  mode: TrainingMode;
  filter: FilterOptions;
  matchingCount: number | null;
  puzzle: Puzzle | null;
  timeline: PlyNode[];
  currentPly: number;
  viewPly: number;
  maxReplayPly: number;
  status: PuzzleStatus;
  playerColor: SideColor;
  orientation: SideColor;
  hintLevel: 0 | 1 | 2;
  feedback: FeedbackState;
  isAnalyzing: boolean;
  analysisMoves: AnalysisMove[];
  activeFen: string;
  progress: UserProgress;
  onHint: () => void;
  onRetry: () => void;
  onReveal: () => void;
  onToggleAnalyze: () => void;
  onUndoAnalysis: () => void;
  onResetAnalysis: () => void;
  onFlip: () => void;
  onNext: () => void;
  onGoToPly: (ply: number) => void;
  onOpenFilter: () => void;
  onOpenMistakes: () => void;
  onPracticeTheme: (themeId: string) => void;
}

export function ControlPanel({
  mode,
  filter,
  matchingCount,
  puzzle,
  timeline,
  viewPly,
  maxReplayPly,
  status,
  playerColor,
  orientation,
  hintLevel,
  feedback,
  isAnalyzing,
  analysisMoves,
  activeFen,
  progress,
  onHint,
  onRetry,
  onReveal,
  onToggleAnalyze,
  onUndoAnalysis,
  onResetAnalysis,
  onFlip,
  onNext,
  onGoToPly,
  onOpenFilter,
  onOpenMistakes,
  onPracticeTheme,
}: ControlPanelProps) {
  const [copiedFen, setCopiedFen] = useState(false);

  const isCompleted = status === 'solved' || status === 'revealed';
  const totalPlayerMoves = puzzle ? Math.floor(puzzle.moves.length / 2) : 0;
  const objective = puzzle
    ? getObjectiveText(puzzle.themes, progress.settings.showObjectiveHint)
    : '';

  const visibleTimeline = timeline.slice(1, maxReplayPly + 1);
  const recentHistory = progress.ratingHistory.slice(-10);

  const feedbackStyles: Record<FeedbackState['tone'], string> = {
    neutral:
      'bg-[#F3EFFD] dark:bg-[#241E3A] border-[#7C3AED]/15 dark:border-[#A78BFA]/20 text-[#1E1B2E] dark:text-[#F5F3FF]',
    success:
      'bg-emerald-500/12 border-emerald-500/35 text-emerald-700 dark:text-emerald-300',
    error: 'bg-rose-500/12 border-rose-500/35 text-rose-700 dark:text-rose-300',
    info: 'bg-[#EDE9FE] dark:bg-[#3B2D6E]/70 border-[#7C3AED]/25 dark:border-[#A78BFA]/35 text-[#5B21B6] dark:text-[#EDE9FE]',
    warning: 'bg-amber-500/12 border-amber-500/35 text-amber-700 dark:text-amber-300',
  };

  const handleCopyFen = () => {
    if (!activeFen) return;
    navigator.clipboard?.writeText(activeFen).then(() => {
      setCopiedFen(true);
      window.setTimeout(() => setCopiedFen(false), 1600);
    });
  };

  return (
    <aside className="flex flex-col gap-3 w-full">
      {/* Mode Context Strip */}
      {mode === 'custom' && (
        <div className="rounded-2xl border border-[#7C3AED]/15 dark:border-[#A78BFA]/18 bg-white dark:bg-[#1A162B] px-4 py-2.5 flex items-center justify-between gap-2 shadow-xs">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1E1B2E] dark:text-[#F5F3FF]">
              <span className="truncate">
                {filter.themes.length === 0
                  ? 'All Tactical Themes'
                  : filter.themes.map(getThemeLabel).join(', ')}
              </span>
            </div>
            <p className="text-[11px] text-[#5B5478] dark:text-[#A9A2C6] tabular-nums mt-0.5">
              Rating {filter.minRating}–{filter.maxRating}
              {matchingCount !== null && ` · ${matchingCount} matching`} · Unrated
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenFilter}
            className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#EDE9FE] dark:bg-[#241E3A] hover:bg-[#DDD6FE] dark:hover:bg-[#3B2D6E] text-[#7C3AED] dark:text-[#A78BFA] transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filter
          </button>
        </div>
      )}

      {mode === 'mistakes' && (
        <div className="rounded-2xl border border-rose-500/25 bg-rose-500/5 dark:bg-rose-500/10 px-4 py-2.5 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
              Mistake Review Queue
            </p>
            <p className="text-[11px] text-[#5B5478] dark:text-[#A9A2C6] tabular-nums">
              {progress.mistakeQueue.length} puzzle{progress.mistakeQueue.length === 1 ? '' : 's'} left to master
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenMistakes}
            className="shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold bg-white dark:bg-[#241E3A] border border-[#7C3AED]/20 dark:border-[#A78BFA]/20 text-[#1E1B2E] dark:text-[#F5F3FF] hover:bg-[#EDE9FE] dark:hover:bg-[#3B2D6E]"
          >
            View Queue
          </button>
        </div>
      )}

      {/* Turn, Objective & Live Feedback Card (M3 Elevated Card) */}
      <div className="rounded-2xl border border-[#7C3AED]/14 dark:border-[#A78BFA]/16 bg-white dark:bg-[#1A162B] p-4 shadow-sm">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <span
              className={`w-8 h-8 rounded-xl flex items-center justify-center border shadow-xs shrink-0 ${
                playerColor === 'white'
                  ? 'bg-[#FAF8FF] border-[#7C3AED]/25 text-[#1E1B2E]'
                  : 'bg-[#1E1B2E] border-[#A78BFA]/35 text-[#F5F3FF]'
              }`}
              aria-hidden="true"
            >
              <span className="text-base leading-none">
                {playerColor === 'white' ? '♔' : '♚'}
              </span>
            </span>
            <div>
              <h2 className="text-sm font-bold text-[#1E1B2E] dark:text-[#F5F3FF] leading-tight">
                {playerColor === 'white' ? 'White to move' : 'Black to move'}
              </h2>
              <p className="text-xs text-[#5B5478] dark:text-[#A9A2C6] mt-0.5">{objective}</p>
            </div>
          </div>

          {puzzle && (
            <div className="text-right shrink-0">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold tabular-nums bg-[#EDE9FE] dark:bg-[#3B2D6E] text-[#7C3AED] dark:text-[#F5F3FF]">
                {isCompleted ? `★ ${puzzle.rating}` : mode === 'rated' ? 'Rated' : 'Practice'}
              </span>
            </div>
          )}
        </div>

        {/* Live Status Banner */}
        <div
          className={`rounded-xl border px-3 py-2.5 transition-colors ${
            isAnalyzing
              ? 'bg-[#EDE9FE] dark:bg-[#3B2D6E]/75 border-[#7C3AED]/35 dark:border-[#A78BFA]/45 text-[#5B21B6] dark:text-[#F5F3FF]'
              : feedbackStyles[feedback.tone]
          }`}
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs sm:text-[13px] font-semibold leading-snug">
              {isAnalyzing ? 'Analysis Sandbox Active' : feedback.title}
            </p>
            {typeof feedback.ratingDelta === 'number' && !isAnalyzing && (
              <span
                className={`shrink-0 px-2 py-0.5 rounded-full text-xs font-bold tabular-nums ${
                  feedback.ratingDelta >= 0
                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                }`}
              >
                {feedback.ratingDelta >= 0 ? `+${feedback.ratingDelta}` : feedback.ratingDelta}
              </span>
            )}
          </div>
          {(isAnalyzing || feedback.detail) && (
            <p className="text-[11px] opacity-85 mt-0.5 leading-snug">
              {isAnalyzing
                ? 'Freely move pieces for both sides to explore variations.'
                : feedback.detail}
            </p>
          )}
        </div>

        {/* Primary Controls */}
        <div className="grid grid-cols-4 gap-1.5 mt-3">
          <button
            type="button"
            onClick={onHint}
            disabled={!puzzle || status !== 'solving' || isAnalyzing}
            title="Show Hint (H)"
            className="flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl border border-[#7C3AED]/14 dark:border-[#A78BFA]/16 bg-[#FAF8FF] dark:bg-[#241E3A] hover:bg-[#EDE9FE] dark:hover:bg-[#3B2D6E] disabled:opacity-40 disabled:pointer-events-none text-[#1E1B2E] dark:text-[#F5F3FF] transition-colors"
          >
            <Lightbulb className="w-4 h-4 text-amber-500" />
            <span className="text-[11px] font-semibold">
              {hintLevel === 1 ? 'Show Move' : 'Hint'}
            </span>
          </button>

          <button
            type="button"
            onClick={onRetry}
            disabled={!puzzle}
            title="Retry Puzzle (R)"
            className="flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl border border-[#7C3AED]/14 dark:border-[#A78BFA]/16 bg-[#FAF8FF] dark:bg-[#241E3A] hover:bg-[#EDE9FE] dark:hover:bg-[#3B2D6E] disabled:opacity-40 disabled:pointer-events-none text-[#1E1B2E] dark:text-[#F5F3FF] transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span className="text-[11px] font-semibold">Retry</span>
          </button>

          <button
            type="button"
            onClick={onReveal}
            disabled={!puzzle || isCompleted}
            title="Reveal Solution (S)"
            className="flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl border border-[#7C3AED]/14 dark:border-[#A78BFA]/16 bg-[#FAF8FF] dark:bg-[#241E3A] hover:bg-[#EDE9FE] dark:hover:bg-[#3B2D6E] disabled:opacity-40 disabled:pointer-events-none text-[#1E1B2E] dark:text-[#F5F3FF] transition-colors"
          >
            <Eye className="w-4 h-4 text-[#7C3AED] dark:text-[#A78BFA]" />
            <span className="text-[11px] font-semibold">Solution</span>
          </button>

          <button
            type="button"
            onClick={onToggleAnalyze}
            disabled={!puzzle}
            title="Toggle Free Analysis (A)"
            className={`flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl border transition-colors disabled:opacity-40 disabled:pointer-events-none ${
              isAnalyzing
                ? 'border-[#7C3AED] dark:border-[#A78BFA] bg-[#EDE9FE] dark:bg-[#3B2D6E] text-[#7C3AED] dark:text-[#F5F3FF]'
                : 'border-[#7C3AED]/14 dark:border-[#A78BFA]/16 bg-[#FAF8FF] dark:bg-[#241E3A] hover:bg-[#EDE9FE] dark:hover:bg-[#3B2D6E] text-[#1E1B2E] dark:text-[#F5F3FF]'
            }`}
          >
            <Microscope className="w-4 h-4" />
            <span className="text-[11px] font-semibold">Analyze</span>
          </button>
        </div>

        {/* Next Puzzle CTA + Flip */}
        <div className="flex items-center gap-2 mt-2.5">
          <button
            type="button"
            onClick={onFlip}
            title="Flip Board (F)"
            aria-label="Flip board"
            className="p-2.5 rounded-xl border border-[#7C3AED]/14 dark:border-[#A78BFA]/16 bg-[#FAF8FF] dark:bg-[#241E3A] hover:bg-[#EDE9FE] dark:hover:bg-[#3B2D6E] text-[#5B5478] dark:text-[#A9A2C6] transition-colors"
          >
            <FlipVertical2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onNext}
            className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold transition-all active:scale-[0.98] ${
              isCompleted
                ? 'bg-[#7C3AED] hover:bg-[#6D28D9] dark:bg-[#A78BFA] dark:hover:bg-[#C4B5FD] text-white dark:text-[#0F0D1A] shadow-md shadow-[#7C3AED]/25'
                : 'bg-[#1E1B2E] hover:bg-[#2E2747] dark:bg-[#3B2D6E] dark:hover:bg-[#4C3A8A] text-[#F5F3FF]'
            }`}
          >
            {isCompleted ? 'Next Puzzle' : 'Skip / Next'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Move History & Replay / Analysis Bar */}
      <div className="rounded-2xl border border-[#7C3AED]/14 dark:border-[#A78BFA]/16 bg-white dark:bg-[#1A162B] p-3.5 shadow-sm">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-xs font-semibold text-[#5B5478] dark:text-[#A9A2C6] uppercase tracking-wider">
            {isAnalyzing ? 'Analysis Line' : 'Solution Moves'}
          </span>

          {isAnalyzing ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onUndoAnalysis}
                disabled={analysisMoves.length === 0}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#EDE9FE] dark:bg-[#241E3A] disabled:opacity-40 text-[#7C3AED] dark:text-[#A78BFA] hover:bg-[#DDD6FE] dark:hover:bg-[#3B2D6E]"
              >
                <Undo2 className="w-3 h-3" />
                Undo
              </button>
              <button
                type="button"
                onClick={onResetAnalysis}
                disabled={analysisMoves.length === 0}
                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#EDE9FE] dark:bg-[#241E3A] disabled:opacity-40 text-[#7C3AED] dark:text-[#A78BFA] hover:bg-[#DDD6FE] dark:hover:bg-[#3B2D6E]"
              >
                Reset
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => onGoToPly(0)}
                disabled={viewPly <= 0}
                aria-label="First position"
                className="p-1 rounded-lg text-[#5B5478] dark:text-[#A9A2C6] hover:text-[#1E1B2E] dark:hover:text-[#F5F3FF] hover:bg-[#EDE9FE] dark:hover:bg-[#241E3A] disabled:opacity-30"
              >
                <ChevronFirst className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onGoToPly(viewPly - 1)}
                disabled={viewPly <= 0}
                aria-label="Previous move"
                className="p-1 rounded-lg text-[#5B5478] dark:text-[#A9A2C6] hover:text-[#1E1B2E] dark:hover:text-[#F5F3FF] hover:bg-[#EDE9FE] dark:hover:bg-[#241E3A] disabled:opacity-30"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onGoToPly(viewPly + 1)}
                disabled={viewPly >= maxReplayPly}
                aria-label="Next move"
                className="p-1 rounded-lg text-[#5B5478] dark:text-[#A9A2C6] hover:text-[#1E1B2E] dark:hover:text-[#F5F3FF] hover:bg-[#EDE9FE] dark:hover:bg-[#241E3A] disabled:opacity-30"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onGoToPly(maxReplayPly)}
                disabled={viewPly >= maxReplayPly}
                aria-label="Latest move"
                className="p-1 rounded-lg text-[#5B5478] dark:text-[#A9A2C6] hover:text-[#1E1B2E] dark:hover:text-[#F5F3FF] hover:bg-[#EDE9FE] dark:hover:bg-[#241E3A] disabled:opacity-30"
              >
                <ChevronLast className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Move Pills */}
        <div className="min-h-[36px] max-h-[84px] overflow-y-auto slim-scroll flex flex-wrap gap-1 items-start">
          {isAnalyzing ? (
            analysisMoves.length === 0 ? (
              <span className="text-xs text-[#5B5478] dark:text-[#A9A2C6] py-1">
                Play moves on the board to test alternate lines…
              </span>
            ) : (
              analysisMoves.map((m, idx) => (
                <span
                  key={`${idx}-${m.san}`}
                  className="px-2 py-0.5 rounded-md text-xs font-mono font-medium bg-[#EDE9FE] dark:bg-[#3B2D6E] text-[#7C3AED] dark:text-[#F5F3FF]"
                >
                  {idx + 1}. {m.san}
                </span>
              ))
            )
          ) : visibleTimeline.length === 0 ? (
            <span className="text-xs text-[#5B5478] dark:text-[#A9A2C6] py-1">
              Waiting for setup move…
            </span>
          ) : (
            visibleTimeline.map((node) => {
              const isSetup = node.ply === 1;
              const isPlayerMove = node.ply % 2 === 0;
              const active = viewPly === node.ply;
              return (
                <button
                  key={node.ply}
                  type="button"
                  onClick={() => onGoToPly(node.ply)}
                  className={`px-2 py-0.5 rounded-md text-xs font-mono font-semibold transition-colors ${
                    active
                      ? 'bg-[#7C3AED] dark:bg-[#A78BFA] text-white dark:text-[#0F0D1A]'
                      : isSetup
                        ? 'bg-[#F3EFFD] dark:bg-[#241E3A] text-[#5B5478] dark:text-[#A9A2C6] hover:bg-[#EDE9FE] dark:hover:bg-[#3B2D6E]'
                        : isPlayerMove
                          ? 'bg-[#EDE9FE] dark:bg-[#3B2D6E]/70 text-[#7C3AED] dark:text-[#DDD6FE] hover:bg-[#DDD6FE] dark:hover:bg-[#3B2D6E]'
                          : 'bg-[#F3EFFD] dark:bg-[#241E3A] text-[#1E1B2E] dark:text-[#F5F3FF] hover:bg-[#EDE9FE] dark:hover:bg-[#3B2D6E]'
                  }`}
                >
                  {isSetup ? `…${node.san}` : node.san}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Puzzle Metadata & Post-Solve Details */}
      {puzzle && (
        <div className="rounded-2xl border border-[#7C3AED]/14 dark:border-[#A78BFA]/16 bg-white dark:bg-[#1A162B] p-3.5 shadow-sm">
          <div className="flex items-center justify-between gap-2 text-xs text-[#5B5478] dark:text-[#A9A2C6]">
            <span className="font-mono font-medium">#{puzzle.id}</span>
            <span className="tabular-nums">
              {totalPlayerMoves} {totalPlayerMoves === 1 ? 'move' : 'moves'} to solve
              {isCompleted && ` · Rating ${puzzle.rating}`}
            </span>
          </div>

          {isCompleted ? (
            <div className="mt-2.5 space-y-2.5">
              <div className="flex flex-wrap gap-1.5">
                {puzzle.themes.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => onPracticeTheme(t)}
                    title={`Practice ${getThemeLabel(t)} puzzles`}
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#EDE9FE] dark:bg-[#241E3A] hover:bg-[#7C3AED] dark:hover:bg-[#3B2D6E] text-[#7C3AED] dark:text-[#A78BFA] hover:text-white dark:hover:text-[#F5F3FF] transition-colors"
                  >
                    {getThemeLabel(t)}
                  </button>
                ))}
              </div>

              {puzzle.openingTags.length > 0 && (
                <p className="text-[11px] text-[#5B5478] dark:text-[#A9A2C6]">
                  Opening:{' '}
                  <span className="font-medium text-[#1E1B2E] dark:text-[#F5F3FF]">
                    {puzzle.openingTags.map(formatOpeningTag).join(' · ')}
                  </span>
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-[#7C3AED]/10 dark:border-[#A78BFA]/12">
                <button
                  type="button"
                  onClick={handleCopyFen}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5B5478] dark:text-[#A9A2C6] hover:text-[#7C3AED] dark:hover:text-[#A78BFA]"
                >
                  {copiedFen ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedFen ? 'FEN Copied' : 'Copy FEN'}
                </button>
                <span className="text-[#7C3AED]/25 dark:text-[#A78BFA]/25">·</span>
                <a
                  href={getLichessAnalysisUrl(activeFen, orientation)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5B5478] dark:text-[#A9A2C6] hover:text-[#7C3AED] dark:hover:text-[#A78BFA]"
                >
                  Lichess Analysis
                  <ExternalLink className="w-3 h-3" />
                </a>
                {puzzle.gameUrl && (
                  <>
                    <span className="text-[#7C3AED]/25 dark:text-[#A78BFA]/25">·</span>
                    <a
                      href={puzzle.gameUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5B5478] dark:text-[#A9A2C6] hover:text-[#7C3AED] dark:hover:text-[#A78BFA]"
                    >
                      Source Game
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </>
                )}
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-[#5B5478] dark:text-[#A9A2C6] mt-1.5">
              Rating and tactical motifs unlock once you solve or reveal the puzzle.
            </p>
          )}

          {/* Compact Recent Rated Session Strip */}
          {recentHistory.length > 0 && (
            <div className="mt-3 pt-2.5 border-t border-[#7C3AED]/10 dark:border-[#A78BFA]/12 flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-[#5B5478] dark:text-[#A9A2C6]">
                Recent rated
              </span>
              <div className="flex items-center gap-1">
                {recentHistory.map((entry, i) => (
                  <span
                    key={`${entry.timestamp}-${i}`}
                    title={`${entry.result === 'solved' ? 'Solved' : 'Missed'} (${entry.delta >= 0 ? '+' : ''}${entry.delta}) → ${entry.rating}`}
                    className={`w-2 h-2 rounded-full ${
                      entry.result === 'solved' ? 'bg-emerald-500' : 'bg-rose-500'
                    }`}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
