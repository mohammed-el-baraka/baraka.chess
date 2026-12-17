import {
  ArrowRight,
  Eye,
  Lightbulb,
  ListTree,
  Microscope,
  RotateCcw,
} from 'lucide-react';
import type { PuzzleStatus } from '../types/puzzle';

interface MobileActionBarProps {
  hasPuzzle: boolean;
  status: PuzzleStatus;
  isAnalyzing: boolean;
  onHint: () => void;
  onRetry: () => void;
  onReveal: () => void;
  onToggleAnalyze: () => void;
  onOpenDetails: () => void;
  onNext: () => void;
}

export function MobileActionBar({
  hasPuzzle,
  status,
  isAnalyzing,
  onHint,
  onRetry,
  onReveal,
  onToggleAnalyze,
  onOpenDetails,
  onNext,
}: MobileActionBarProps) {
  const isCompleted = status === 'solved' || status === 'revealed';

  return (
    <div className="lg:hidden sticky bottom-0 z-20 border-t border-zinc-200/80 dark:border-zinc-800/90 bg-white/95 dark:bg-[#13161c]/95 backdrop-blur-md px-2.5 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      <div className="max-w-lg mx-auto grid grid-cols-5 gap-1.5 items-stretch">
        <button
          type="button"
          onClick={onHint}
          disabled={!hasPuzzle || status !== 'solving' || isAnalyzing}
          className="flex flex-col items-center justify-center gap-0.5 min-h-[46px] rounded-xl bg-zinc-100 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-200 disabled:opacity-35 active:scale-95 transition-all"
        >
          <Lightbulb className="w-4 h-4 text-amber-500" />
          <span className="text-[10px] font-semibold">Hint</span>
        </button>

        <button
          type="button"
          onClick={onRetry}
          disabled={!hasPuzzle}
          className="flex flex-col items-center justify-center gap-0.5 min-h-[46px] rounded-xl bg-zinc-100 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-200 disabled:opacity-35 active:scale-95 transition-all"
        >
          <RotateCcw className="w-4 h-4" />
          <span className="text-[10px] font-semibold">Retry</span>
        </button>

        {isCompleted ? (
          <button
            type="button"
            onClick={onToggleAnalyze}
            disabled={!hasPuzzle}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[46px] rounded-xl active:scale-95 transition-all ${
              isAnalyzing
                ? 'bg-violet-500/20 text-violet-600 dark:text-violet-300 ring-1 ring-violet-500/50'
                : 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-200'
            }`}
          >
            <Microscope className="w-4 h-4" />
            <span className="text-[10px] font-semibold">Analyze</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onReveal}
            disabled={!hasPuzzle}
            className="flex flex-col items-center justify-center gap-0.5 min-h-[46px] rounded-xl bg-zinc-100 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-200 disabled:opacity-35 active:scale-95 transition-all"
          >
            <Eye className="w-4 h-4 text-sky-500" />
            <span className="text-[10px] font-semibold">Solution</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenDetails}
          className="flex flex-col items-center justify-center gap-0.5 min-h-[46px] rounded-xl bg-zinc-100 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-200 active:scale-95 transition-all"
        >
          <ListTree className="w-4 h-4" />
          <span className="text-[10px] font-semibold">Moves</span>
        </button>

        <button
          type="button"
          onClick={onNext}
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[46px] rounded-xl font-bold active:scale-95 transition-all ${
            isCompleted
              ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/30'
              : 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
          }`}
        >
          <ArrowRight className="w-4 h-4" />
          <span className="text-[10px] font-bold">{isCompleted ? 'Next' : 'Skip'}</span>
        </button>
      </div>
    </div>
  );
}
