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
      'bg-zinc-100/90 dark:bg-zinc-800/70 border-zinc-200 dark:border-zinc-700/70 text-zinc-900 dark:text-zinc-100',
    success:
      'bg-emerald-500/12 border-emerald-500/35 text-emerald-700 dark:text-emerald-300',
    error: 'bg-rose-500/12 border-rose-500/35 text-rose-700 dark:text-rose-300',
    info: 'bg-sky-500/12 border-sky-500/30 text-sky-700 dark:text-sky-300',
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
      {/* Mode Context Strip (Custom Filter / Mistake Review) */}
      {mode === 'custom' && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#161920] px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              <span className="truncate">
                {filter.themes.length === 0
                  ? 'All Tactical Themes'
                  : filter.themes.map(getThemeLabel).join(', ')}
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums mt-0.5">
              Rating {filter.minRating}–{filter.maxRating}
              {matchingCount !== null && ` · ${matchingCount} matching`} · Unrated
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenFilter}
            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filter
          </button>
        </div>
      )}

      {mode === 'mistakes' && (
        <div className="rounded-xl border border-rose-500/25 bg-rose-500/5 dark:bg-rose-500/10 px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
              Mistake Review Queue
            </p>
            <p className="text-[11px] text-zinc-600 dark:text-zinc-400 tabular-nums">
              {progress.mistakeQueue.length} puzzle{progress.mistakeQueue.length === 1 ? '' : 's'} left to master
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenMistakes}
            className="shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200"
          >
            View Queue
          </button>
        </div>
      )}

      {/* Turn, Objective & Live Feedback Card */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#161920] p-4 shadow-sm">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <span
              className={`w-7 h-7 rounded-lg flex items-center justify-center border shadow-xs shrink-0 ${
                playerColor === 'white'
                  ? 'bg-white border-zinc-300 text-zinc-900'
                  : 'bg-zinc-900 border-zinc-600 text-white'
              }`}
              aria-hidden="true"
            >
              <span className="text-base leading-none">
                {playerColor === 'white' ? '♔' : '♚'}
              </span>
            </span>
            <div>
              <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 leading-tight">
                {playerColor === 'white' ? 'White to move' : 'Black to move'}
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{objective}</p>
            </div>
          </div>

          {puzzle && (
            <div className="text-right shrink-0">
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold tabular-nums bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                {isCompleted ? `★ ${puzzle.rating}` : mode === 'rated' ? 'Rated' : 'Practice'}
              </span>
            </div>
          )}
        </div>

        {/* Live Status Banner */}
        <div
          className={`rounded-xl border px-3 py-2.5 transition-colors ${
            isAnalyzing
              ? 'bg-violet-500/12 border-violet-500/35 text-violet-700 dark:text-violet-300'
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
                className={`shrink-0 px-2 py-0.5 rounded-md text-xs font-bold tabular-nums ${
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
            className="flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-zinc-800/60 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40 disabled:pointer-events-none text-zinc-700 dark:text-zinc-200 transition-colors"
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
            className="flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-zinc-800/60 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40 disabled:pointer-events-none text-zinc-700 dark:text-zinc-200 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span className="text-[11px] font-semibold">Retry</span>
          </button>

          <button
            type="button"
            onClick={onReveal}
            disabled={!puzzle || isCompleted}
            title="Reveal Solution (S)"
            className="flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-zinc-800/60 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40 disabled:pointer-events-none text-zinc-700 dark:text-zinc-200 transition-colors"
          >
            <Eye className="w-4 h-4 text-sky-500" />
            <span className="text-[11px] font-semibold">Solution</span>
          </button>

          <button
            type="button"
            onClick={onToggleAnalyze}
            disabled={!puzzle}
            title="Toggle Free Analysis (A)"
            className={`flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl border transition-colors disabled:opacity-40 disabled:pointer-events-none ${
              isAnalyzing
                ? 'border-violet-500 bg-violet-500/15 text-violet-600 dark:text-violet-300'
                : 'border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-zinc-800/60 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200'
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
            className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-zinc-800/60 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 transition-colors"
          >
            <FlipVertical2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onNext}
            className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold transition-all active:scale-[0.98] ${
              isCompleted
                ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-md shadow-emerald-500/25'
                : 'bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-900'
            }`}
          >
            {isCompleted ? 'Next Puzzle' : 'Skip / Next'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Move History & Replay / Analysis Bar */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#161920] p-3.5 shadow-sm">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
            {isAnalyzing ? 'Analysis Line' : 'Solution Moves'}
          </span>

          {isAnalyzing ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onUndoAnalysis}
                disabled={analysisMoves.length === 0}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold bg-zinc-100 dark:bg-zinc-800 disabled:opacity-40 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700"
              >
                <Undo2 className="w-3 h-3" />
                Undo
              </button>
              <button
                type="button"
                onClick={onResetAnalysis}
                disabled={analysisMoves.length === 0}
                className="px-2 py-1 rounded-md text-[11px] font-semibold bg-zinc-100 dark:bg-zinc-800 disabled:opacity-40 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700"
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
                className="p-1 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30"
              >
                <ChevronFirst className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onGoToPly(viewPly - 1)}
                disabled={viewPly <= 0}
                aria-label="Previous move"
                className="p-1 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onGoToPly(viewPly + 1)}
                disabled={viewPly >= maxReplayPly}
                aria-label="Next move"
                className="p-1 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onGoToPly(maxReplayPly)}
                disabled={viewPly >= maxReplayPly}
                aria-label="Latest move"
                className="p-1 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30"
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
              <span className="text-xs text-zinc-400 dark:text-zinc-500 py-1">
                Play moves on the board to test alternate lines…
              </span>
            ) : (
              analysisMoves.map((m, idx) => (
                <span
                  key={`${idx}-${m.san}`}
                  className="px-2 py-0.5 rounded-md text-xs font-mono font-medium bg-violet-500/12 text-violet-700 dark:text-violet-300"
                >
                  {idx + 1}. {m.san}
                </span>
              ))
            )
          ) : visibleTimeline.length === 0 ? (
            <span className="text-xs text-zinc-400 dark:text-zinc-500 py-1">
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
                      ? 'bg-emerald-500 text-white'
                      : isSetup
                        ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                        : isPlayerMove
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20'
                          : 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700'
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
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#161920] p-3.5 shadow-sm">
          <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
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
                    className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-zinc-100 dark:bg-zinc-800 hover:bg-emerald-500/15 hover:text-emerald-600 dark:hover:text-emerald-400 text-zinc-700 dark:text-zinc-300 transition-colors"
                  >
                    {getThemeLabel(t)}
                  </button>
                ))}
              </div>

              {puzzle.openingTags.length > 0 && (
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Opening:{' '}
                  <span className="font-medium text-zinc-700 dark:text-zinc-300">
                    {puzzle.openingTags.map(formatOpeningTag).join(' · ')}
                  </span>
                </p>
              )}

              <div className="flex items-center gap-2 pt-1 border-t border-zinc-100 dark:border-zinc-800/80">
                <button
                  type="button"
                  onClick={handleCopyFen}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                  {copiedFen ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedFen ? 'FEN Copied' : 'Copy FEN'}
                </button>
                <span className="text-zinc-300 dark:text-zinc-700">·</span>
                <a
                  href={getLichessAnalysisUrl(activeFen, orientation)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400"
                >
                  Lichess Analysis
                  <ExternalLink className="w-3 h-3" />
                </a>
                {puzzle.gameUrl && (
                  <>
                    <span className="text-zinc-300 dark:text-zinc-700">·</span>
                    <a
                      href={puzzle.gameUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400"
                    >
                      Source Game
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </>
                )}
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-1.5">
              Rating and tactical motifs unlock once you solve or reveal the puzzle.
            </p>
          )}

          {/* Compact Recent Rated Session Strip */}
          {recentHistory.length > 0 && (
            <div className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-zinc-400 dark:text-zinc-500">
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
