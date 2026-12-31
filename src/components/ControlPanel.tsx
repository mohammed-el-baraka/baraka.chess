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
  FlipVertical2,
  GraduationCap,
  Lightbulb,
  Microscope,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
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
import { buildPostPuzzleLesson, buildPreSolveCoachTip } from '../lib/barkokCoach';
import { UI_STRINGS, type AppLanguage } from '../lib/i18n';
import { BarkokMascot, type BarkokMood } from './BarkokMascot';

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
  currentPly,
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
  const [showPreSolveTip, setShowPreSolveTip] = useState(false);

  const lang: AppLanguage = progress.settings.language || 'en';
  const ui = UI_STRINGS[lang];
  const isCompleted = status === 'solved' || status === 'revealed';
  const isViewingHistory = status === 'solving' && viewPly < currentPly;
  const totalPlayerMoves = puzzle ? Math.floor(puzzle.moves.length / 2) : 0;
  const objective = puzzle
    ? getObjectiveText(puzzle.themes, progress.settings.showObjectiveHint, lang)
    : '';

  const coachMood: BarkokMood =
    status === 'wrong'
      ? 'oops'
      : status === 'solved'
        ? 'happy'
        : hintLevel > 0 || status === 'revealed'
          ? 'hint'
          : status === 'solving'
            ? 'coaching'
            : 'thinking';

  const postLesson =
    puzzle && isCompleted && timeline.length >= 3
      ? buildPostPuzzleLesson(puzzle, timeline, lang)
      : null;

  const preSolveTip = puzzle && !isCompleted ? buildPreSolveCoachTip(puzzle, lang) : null;

  const baseFenParts = puzzle ? puzzle.fen.split(' ') : [];
  const initialTurnIsWhite = baseFenParts[1] !== 'b';
  const initialFullMove = Math.max(1, Number.parseInt(baseFenParts[5] || '1', 10) || 1);
  const formatPlyLabel = (node: PlyNode): string => {
    const plyIdx = node.ply - 1;
    const startHalfMove = (initialFullMove - 1) * 2 + (initialTurnIsWhite ? 0 : 1);
    const curHalfMove = startHalfMove + plyIdx;
    const moveNum = Math.floor(curHalfMove / 2) + 1;
    const isWhiteMove = curHalfMove % 2 === 0;
    if (isWhiteMove) return `${moveNum}. ${node.san ?? ''}`;
    if (node.ply === 1) return `${moveNum}… ${node.san ?? ''}`;
    return node.san ?? '';
  };

  const visibleTimeline = timeline.slice(1, maxReplayPly + 1);

  const feedbackStyles: Record<FeedbackState['tone'], string> = {
    neutral:
      'bg-[#EDF3E8] dark:bg-[#202B23] border-[#E2E6DE] dark:border-[#344237] text-[#202B27] dark:text-[#EEF3E9]',
    success:
      'bg-emerald-500/12 border-emerald-500/35 text-emerald-700 dark:text-emerald-300',
    error: 'bg-rose-500/12 border-rose-500/35 text-rose-700 dark:text-rose-300',
    info: 'bg-[#EDF3E8] dark:bg-[#26362A]/70 border-[#236349]/25 dark:border-[#AAD4AD]/35 text-[#184D38] dark:text-[#EDF3E8]',
    warning:
      'bg-[#FAF3E7] dark:bg-[#26362A] border-[#95692D]/35 dark:border-[#DBBC7B]/40 text-[#95692D] dark:text-[#DBBC7B]',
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
        <div className="rounded-2xl border border-[#E2E6DE] dark:border-[#344237] bg-white dark:bg-[#1C261F] px-4 py-2.5 flex items-center justify-between gap-2 shadow-xs">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#202B27] dark:text-[#EEF3E9]">
              <span className="truncate">
                {filter.themes.length === 0
                  ? ui.themesNav
                  : filter.themes.map((t) => getThemeLabel(t, lang)).join(', ')}
              </span>
            </div>
            <p className="text-[11px] text-[#52605A] dark:text-[#BECABE] tabular-nums mt-0.5">
              Elo {filter.minRating}–{filter.maxRating}
              {matchingCount !== null && ` · ${matchingCount.toLocaleString()}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenFilter}
            className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#EDF3E8] dark:bg-[#202B23] hover:bg-[#BCE1B9] dark:hover:bg-[#26362A] text-[#236349] dark:text-[#AAD4AD] transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {ui.themesNav}
          </button>
        </div>
      )}

      {mode === 'mistakes' && (
        <div className="rounded-2xl border border-rose-500/25 bg-rose-500/5 dark:bg-rose-500/10 px-4 py-2.5 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
              {ui.mistakesArenaTitle}
            </p>
            <p className="text-[11px] text-[#52605A] dark:text-[#BECABE] tabular-nums">
              {ui.toReviewBadge(progress.mistakeQueue.length)}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenMistakes}
            className="shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold bg-white dark:bg-[#202B23] border border-[#236349]/20 dark:border-[#AAD4AD]/20 text-[#202B27] dark:text-[#EEF3E9]"
          >
            {ui.viewQueueCta}
          </button>
        </div>
      )}

      {/* Coach Barkok Live Teaching & Controls Card */}
      <div className="rounded-2xl border border-[#E2E6DE] dark:border-[#344237] bg-white dark:bg-[#1C261F] p-4 shadow-sm">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <BarkokMascot mood={coachMood} size={42} />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className={`w-3.5 h-3.5 rounded-sm border shrink-0 ${
                    playerColor === 'white'
                      ? 'bg-[#FAFAF7] border-[#236349]/40'
                      : 'bg-[#202B27] border-[#AAD4AD]/50'
                  }`}
                />
                <h2 className="text-sm font-extrabold text-[#202B27] dark:text-[#EEF3E9] truncate">
                  {playerColor === 'white' ? ui.whiteToMove : ui.blackToMove}
                </h2>
              </div>
              <p className="text-xs text-[#52605A] dark:text-[#BECABE] mt-0.5 truncate">
                {objective}
              </p>
            </div>
          </div>

          {puzzle && (
            <div className="text-end shrink-0">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums bg-[#EDF3E8] dark:bg-[#26362A] text-[#236349] dark:text-[#EEF3E9]">
                {isCompleted ? `★ ${puzzle.rating}` : ui.coachName}
              </span>
            </div>
          )}
        </div>

        {/* Barkok Live Dialogue Bubble */}
        <div
          className={`rounded-xl border px-3 py-2.5 transition-colors ${
            isAnalyzing
              ? 'bg-[#EDF3E8] dark:bg-[#26362A]/75 border-[#236349]/35 dark:border-[#AAD4AD]/45 text-[#184D38] dark:text-[#EEF3E9]'
              : feedbackStyles[feedback.tone]
          }`}
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs sm:text-[13px] font-bold leading-snug">
              {isAnalyzing ? ui.analysisLineHeading : feedback.title}
            </p>
            {typeof feedback.ratingDelta === 'number' && !isAnalyzing && (
              <span
                dir="ltr"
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
            <p className="text-[11.5px] opacity-90 mt-1 leading-relaxed">
              {isAnalyzing
                ? 'Move pieces freely for both sides to explore variations.'
                : feedback.detail}
            </p>
          )}
        </div>

        {/* Optional Pre-Solve Radar Clue Toggle (Teaches pattern thinking without spoiling coordinates!) */}
        {!isCompleted && preSolveTip && !isAnalyzing && (
          <div className="mt-2">
            <button
              type="button"
              onClick={() => setShowPreSolveTip((v) => !v)}
              className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#236349] dark:text-[#AAD4AD] hover:underline"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#95692D] dark:text-[#DBBC7B]" />
              {showPreSolveTip
                ? lang === 'ar'
                  ? 'إخفاء رادار برقوق التكتيكي'
                  : lang === 'fr'
                    ? 'Masquer le radar tactique'
                    : 'Hide Barkok’s tactical radar'
                : lang === 'ar'
                  ? 'اسأل برقوق: ما الفكرة التكتيكية هنا؟'
                  : lang === 'fr'
                    ? 'Demander à Barkok : quelle idée chercher ?'
                    : 'Ask Barkok: What tactical idea should I look for?'}
            </button>
            {showPreSolveTip && (
              <p className="mt-1.5 rounded-xl bg-[#FAF3E7] dark:bg-[#202B23] border border-[#95692D]/25 dark:border-[#DBBC7B]/30 px-3 py-2 text-[11.5px] text-[#202B27] dark:text-[#EEF3E9] leading-relaxed">
                {preSolveTip}
              </p>
            )}
          </div>
        )}

        {/* Primary Controls */}
        <div className="grid grid-cols-4 gap-1.5 mt-3">
          <button
            type="button"
            onClick={onHint}
            disabled={!puzzle || status !== 'solving' || isAnalyzing}
            title="Show Hint (H)"
            className="flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl border border-[#E2E6DE] dark:border-[#344237] bg-[#FAFAF7] dark:bg-[#202B23] hover:bg-[#EDF3E8] dark:hover:bg-[#26362A] disabled:opacity-40 disabled:pointer-events-none text-[#202B27] dark:text-[#EEF3E9] transition-colors"
          >
            <Lightbulb className="w-4 h-4 text-[#95692D] dark:text-[#DBBC7B]" />
            <span className="text-[11px] font-semibold truncate max-w-full">
              {hintLevel === 1 ? ui.showMoveBtn : ui.hintBtn}
            </span>
          </button>

          <button
            type="button"
            onClick={onRetry}
            disabled={!puzzle}
            title="Retry Puzzle (R)"
            className="flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl border border-[#E2E6DE] dark:border-[#344237] bg-[#FAFAF7] dark:bg-[#202B23] hover:bg-[#EDF3E8] dark:hover:bg-[#26362A] disabled:opacity-40 disabled:pointer-events-none text-[#202B27] dark:text-[#EEF3E9] transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span className="text-[11px] font-semibold truncate max-w-full">{ui.retryBtn}</span>
          </button>

          <button
            type="button"
            onClick={onReveal}
            disabled={!puzzle || isCompleted}
            title="Teach Solution (S)"
            className="flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl border border-[#E2E6DE] dark:border-[#344237] bg-[#FAFAF7] dark:bg-[#202B23] hover:bg-[#EDF3E8] dark:hover:bg-[#26362A] disabled:opacity-40 disabled:pointer-events-none text-[#202B27] dark:text-[#EEF3E9] transition-colors"
          >
            <GraduationCap className="w-4 h-4 text-[#236349] dark:text-[#AAD4AD]" />
            <span className="text-[11px] font-semibold truncate max-w-full">{ui.solutionBtn}</span>
          </button>

          <button
            type="button"
            onClick={onToggleAnalyze}
            disabled={!puzzle}
            title="Toggle Free Analysis (A)"
            className={`flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl border transition-colors disabled:opacity-40 disabled:pointer-events-none ${
              isAnalyzing
                ? 'border-[#236349] dark:border-[#AAD4AD] bg-[#EDF3E8] dark:bg-[#26362A] text-[#236349] dark:text-[#EEF3E9]'
                : 'border-[#E2E6DE] dark:border-[#344237] bg-[#FAFAF7] dark:bg-[#202B23] hover:bg-[#EDF3E8] dark:hover:bg-[#26362A] text-[#202B27] dark:text-[#EEF3E9]'
            }`}
          >
            <Microscope className="w-4 h-4" />
            <span className="text-[11px] font-semibold truncate max-w-full">{ui.analyzeBtn}</span>
          </button>
        </div>

        {/* Next Puzzle CTA + Flip */}
        <div className="flex items-center gap-2 mt-2.5">
          <button
            type="button"
            onClick={onFlip}
            title="Flip Board (F)"
            aria-label="Flip board"
            className="p-2.5 rounded-xl border border-[#E2E6DE] dark:border-[#344237] bg-[#FAFAF7] dark:bg-[#202B23] hover:bg-[#EDF3E8] dark:hover:bg-[#26362A] text-[#52605A] dark:text-[#BECABE] transition-colors"
          >
            <FlipVertical2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setShowPreSolveTip(false);
              onNext();
            }}
            className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold transition-all active:scale-[0.98] ${
              isCompleted
                ? 'bg-[#236349] hover:bg-[#184D38] dark:bg-[#AAD4AD] dark:hover:bg-[#C4E6C2] text-white dark:text-[#151C18] shadow-md shadow-[#236349]/25'
                : 'bg-[#202B27] hover:bg-[#184D38] dark:bg-[#26362A] dark:hover:bg-[#2F4234] text-[#EEF3E9]'
            }`}
          >
            {isCompleted ? ui.nextPuzzleBtn : ui.skipNextBtn}
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </button>
        </div>
      </div>

      {/* Post-Solve / Post-Reveal Barkok Tactical Lesson Card! */}
      {postLesson && (
        <div className="rounded-2xl border border-[#236349]/30 dark:border-[#AAD4AD]/35 bg-[#EDF3E8]/75 dark:bg-[#1C261F] p-3.5 shadow-sm space-y-2">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-[#236349] dark:text-[#AAD4AD] shrink-0" />
            <h3 className="text-xs font-extrabold text-[#184D38] dark:text-[#AAD4AD]">
              {postLesson.headline}
            </h3>
          </div>
          <p className="text-xs text-[#202B27] dark:text-[#EEF3E9] leading-relaxed">
            {postLesson.explanation}
          </p>
          <div className="rounded-xl bg-white/90 dark:bg-[#202B23] border border-[#95692D]/25 dark:border-[#DBBC7B]/30 px-3 py-2 flex items-start gap-2">
            <Lightbulb className="w-3.5 h-3.5 text-[#95692D] dark:text-[#DBBC7B] shrink-0 mt-0.5" />
            <p className="text-[11px] font-semibold text-[#52605A] dark:text-[#BECABE] leading-relaxed">
              {postLesson.takeaway}
            </p>
          </div>
        </div>
      )}

      {/* Move History & Replay / Analysis Bar */}
      <div className="rounded-2xl border border-[#E2E6DE] dark:border-[#344237] bg-white dark:bg-[#1C261F] p-3.5 shadow-sm">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-xs font-semibold text-[#52605A] dark:text-[#BECABE] uppercase tracking-wider">
            {isAnalyzing ? ui.analysisLineHeading : ui.solutionMovesHeading}
          </span>

          {isAnalyzing ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onUndoAnalysis}
                disabled={analysisMoves.length === 0}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#EDF3E8] dark:bg-[#202B23] disabled:opacity-40 text-[#236349] dark:text-[#AAD4AD]"
              >
                <Undo2 className="w-3 h-3" />
                Undo
              </button>
              <button
                type="button"
                onClick={onResetAnalysis}
                disabled={analysisMoves.length === 0}
                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#EDF3E8] dark:bg-[#202B23] disabled:opacity-40 text-[#236349] dark:text-[#AAD4AD]"
              >
                Reset
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-0.5" dir="ltr">
              {isViewingHistory && (
                <button
                  type="button"
                  onClick={() => onGoToPly(currentPly)}
                  className="me-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#236349] dark:bg-[#AAD4AD] text-white dark:text-[#151C18]"
                >
                  {ui.resumeBtn}
                </button>
              )}
              <button
                type="button"
                onClick={() => onGoToPly(0)}
                disabled={viewPly <= 0}
                aria-label="First position"
                className="p-1 rounded-lg text-[#52605A] dark:text-[#BECABE] disabled:opacity-30"
              >
                <ChevronFirst className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onGoToPly(viewPly - 1)}
                disabled={viewPly <= 0}
                aria-label="Previous move"
                className="p-1 rounded-lg text-[#52605A] dark:text-[#BECABE] disabled:opacity-30"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onGoToPly(viewPly + 1)}
                disabled={viewPly >= maxReplayPly}
                aria-label="Next move"
                className="p-1 rounded-lg text-[#52605A] dark:text-[#BECABE] disabled:opacity-30"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onGoToPly(maxReplayPly)}
                disabled={viewPly >= maxReplayPly}
                aria-label="Latest move"
                className="p-1 rounded-lg text-[#52605A] dark:text-[#BECABE] disabled:opacity-30"
              >
                <ChevronLast className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Move Pills (always LTR so SAN notation like 18. Qb8+ never flips in Arabic!) */}
        <div
          dir="ltr"
          className="min-h-[34px] max-h-[80px] overflow-y-auto slim-scroll flex flex-wrap gap-1 items-start"
        >
          {isAnalyzing ? (
            analysisMoves.length === 0 ? (
              <span className="text-xs text-[#52605A] dark:text-[#BECABE] py-1">
                Play moves on the board to test alternate lines…
              </span>
            ) : (
              analysisMoves.map((m, idx) => {
                const showBlackEllipsis =
                  m.color === 'b' && (idx === 0 || analysisMoves[idx - 1].color !== 'w');
                const label =
                  m.color === 'w'
                    ? `${m.moveNumber}. ${m.san}`
                    : showBlackEllipsis
                      ? `${m.moveNumber}… ${m.san}`
                      : m.san;
                return (
                  <span
                    key={`${idx}-${m.san}`}
                    className="px-2 py-0.5 rounded-md text-xs font-mono font-medium bg-[#EDF3E8] dark:bg-[#26362A] text-[#236349] dark:text-[#EEF3E9]"
                  >
                    {label}
                  </span>
                );
              })
            )
          ) : visibleTimeline.length === 0 ? (
            <span className="text-xs text-[#52605A] dark:text-[#BECABE] py-1">
              {ui.settingUpTitle}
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
                      ? 'bg-[#236349] dark:bg-[#AAD4AD] text-white dark:text-[#151C18]'
                      : isSetup
                        ? 'bg-[#EDF3E8] dark:bg-[#202B23] text-[#52605A] dark:text-[#BECABE]'
                        : isPlayerMove
                          ? 'bg-[#EDF3E8] dark:bg-[#26362A]/70 text-[#236349] dark:text-[#BCE1B9]'
                          : 'bg-[#EDF3E8] dark:bg-[#202B23] text-[#202B27] dark:text-[#EEF3E9]'
                  }`}
                >
                  {formatPlyLabel(node)}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Puzzle Metadata & Post-Solve Details */}
      {puzzle && (
        <div className="rounded-2xl border border-[#E2E6DE] dark:border-[#344237] bg-white dark:bg-[#1C261F] p-3.5 shadow-sm">
          <div className="flex items-center justify-between gap-2 text-xs text-[#52605A] dark:text-[#BECABE]">
            <span className="font-mono font-medium" dir="ltr">
              #{puzzle.id}
            </span>
            <span className="tabular-nums">
              {totalPlayerMoves} {totalPlayerMoves === 1 ? 'move' : 'moves'}
              {isCompleted && ` · Elo ${puzzle.rating}`}
            </span>
          </div>

          {isCompleted && (
            <div className="mt-2.5 space-y-2.5">
              <div className="flex flex-wrap gap-1.5">
                {puzzle.themes.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => onPracticeTheme(t)}
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#EDF3E8] dark:bg-[#202B23] hover:bg-[#236349] dark:hover:bg-[#26362A] text-[#236349] dark:text-[#AAD4AD] hover:text-white transition-colors"
                  >
                    {getThemeLabel(t, lang)}
                  </button>
                ))}
              </div>

              {puzzle.openingTags.length > 0 && (
                <p className="text-[11px] text-[#52605A] dark:text-[#BECABE]">
                  Opening:{' '}
                  <span className="font-medium text-[#202B27] dark:text-[#EEF3E9]">
                    {puzzle.openingTags.map(formatOpeningTag).join(' · ')}
                  </span>
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-[#E2E6DE] dark:border-[#344237]">
                <button
                  type="button"
                  onClick={handleCopyFen}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#52605A] dark:text-[#BECABE] hover:text-[#236349] dark:hover:text-[#AAD4AD]"
                >
                  {copiedFen ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedFen ? 'FEN Copied' : 'Copy FEN'}
                </button>
                <span className="text-[#236349]/25 dark:text-[#AAD4AD]/25">·</span>
                <a
                  href={getLichessAnalysisUrl(activeFen, orientation)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#52605A] dark:text-[#BECABE] hover:text-[#236349] dark:hover:text-[#AAD4AD]"
                >
                  Lichess Analysis
                  <ExternalLink className="w-3 h-3" />
                </a>
                {puzzle.gameUrl && (
                  <>
                    <span className="text-[#236349]/25 dark:text-[#AAD4AD]/25">·</span>
                    <a
                      href={puzzle.gameUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#52605A] dark:text-[#BECABE] hover:text-[#236349] dark:hover:text-[#AAD4AD]"
                    >
                      Source Game
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
