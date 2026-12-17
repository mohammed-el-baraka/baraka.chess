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
    <div className="lg:hidden sticky bottom-0 z-20 border-t border-[#7C3AED]/14 dark:border-[#A78BFA]/16 bg-white/95 dark:bg-[#1A162B]/95 backdrop-blur-md px-2.5 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      <div className="max-w-lg mx-auto grid grid-cols-5 gap-1.5 items-stretch">
        <button
          type="button"
          onClick={onHint}
          disabled={!hasPuzzle || status !== 'solving' || isAnalyzing}
          className="flex flex-col items-center justify-center gap-0.5 min-h-[46px] rounded-xl bg-[#F3EFFD] dark:bg-[#241E3A] text-[#1E1B2E] dark:text-[#F5F3FF] disabled:opacity-35 active:scale-95 transition-all"
        >
          <Lightbulb className="w-4 h-4 text-amber-500" />
          <span className="text-[10px] font-semibold">Hint</span>
        </button>

        <button
          type="button"
          onClick={onRetry}
          disabled={!hasPuzzle}
          className="flex flex-col items-center justify-center gap-0.5 min-h-[46px] rounded-xl bg-[#F3EFFD] dark:bg-[#241E3A] text-[#1E1B2E] dark:text-[#F5F3FF] disabled:opacity-35 active:scale-95 transition-all"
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
                ? 'bg-[#EDE9FE] dark:bg-[#3B2D6E] text-[#7C3AED] dark:text-[#F5F3FF] ring-1 ring-[#A78BFA]/50'
                : 'bg-[#F3EFFD] dark:bg-[#241E3A] text-[#1E1B2E] dark:text-[#F5F3FF]'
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
            className="flex flex-col items-center justify-center gap-0.5 min-h-[46px] rounded-xl bg-[#F3EFFD] dark:bg-[#241E3A] text-[#1E1B2E] dark:text-[#F5F3FF] disabled:opacity-35 active:scale-95 transition-all"
          >
            <Eye className="w-4 h-4 text-[#7C3AED] dark:text-[#A78BFA]" />
            <span className="text-[10px] font-semibold">Solution</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenDetails}
          className="flex flex-col items-center justify-center gap-0.5 min-h-[46px] rounded-xl bg-[#F3EFFD] dark:bg-[#241E3A] text-[#1E1B2E] dark:text-[#F5F3FF] active:scale-95 transition-all"
        >
          <ListTree className="w-4 h-4" />
          <span className="text-[10px] font-semibold">Moves</span>
        </button>

        <button
          type="button"
          onClick={onNext}
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[46px] rounded-xl font-bold active:scale-95 transition-all ${
            isCompleted
              ? 'bg-[#7C3AED] dark:bg-[#A78BFA] text-white dark:text-[#0F0D1A] shadow-sm shadow-[#7C3AED]/30'
              : 'bg-[#1E1B2E] dark:bg-[#3B2D6E] text-[#F5F3FF]'
          }`}
        >
          <ArrowRight className="w-4 h-4" />
          <span className="text-[10px] font-bold">{isCompleted ? 'Next' : 'Skip'}</span>
        </button>
      </div>
    </div>
  );
}
