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
    <div className="lg:hidden sticky bottom-0 z-20 border-t border-[#E2E6DE] dark:border-[#344237] bg-white/95 dark:bg-[#1C261F]/95 backdrop-blur-md px-2.5 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      <div className="max-w-lg mx-auto grid grid-cols-5 gap-1.5 items-stretch">
        <button
          type="button"
          onClick={onHint}
          disabled={!hasPuzzle || status !== 'solving' || isAnalyzing}
          className="flex flex-col items-center justify-center gap-0.5 min-h-[46px] rounded-xl bg-[#EDF3E8] dark:bg-[#202B23] text-[#202B27] dark:text-[#EEF3E9] disabled:opacity-35 active:scale-95 transition-all"
        >
          <Lightbulb className="w-4 h-4 text-[#95692D] dark:text-[#DBBC7B]" />
          <span className="text-[10px] font-semibold">Hint</span>
        </button>

        <button
          type="button"
          onClick={onRetry}
          disabled={!hasPuzzle}
          className="flex flex-col items-center justify-center gap-0.5 min-h-[46px] rounded-xl bg-[#EDF3E8] dark:bg-[#202B23] text-[#202B27] dark:text-[#EEF3E9] disabled:opacity-35 active:scale-95 transition-all"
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
                ? 'bg-[#EDF3E8] dark:bg-[#26362A] text-[#236349] dark:text-[#EEF3E9] ring-1 ring-[#AAD4AD]/50'
                : 'bg-[#EDF3E8] dark:bg-[#202B23] text-[#202B27] dark:text-[#EEF3E9]'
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
            className="flex flex-col items-center justify-center gap-0.5 min-h-[46px] rounded-xl bg-[#EDF3E8] dark:bg-[#202B23] text-[#202B27] dark:text-[#EEF3E9] disabled:opacity-35 active:scale-95 transition-all"
          >
            <Eye className="w-4 h-4 text-[#236349] dark:text-[#AAD4AD]" />
            <span className="text-[10px] font-semibold">Solution</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenDetails}
          className="flex flex-col items-center justify-center gap-0.5 min-h-[46px] rounded-xl bg-[#EDF3E8] dark:bg-[#202B23] text-[#202B27] dark:text-[#EEF3E9] active:scale-95 transition-all"
        >
          <ListTree className="w-4 h-4" />
          <span className="text-[10px] font-semibold">Moves</span>
        </button>

        <button
          type="button"
          onClick={onNext}
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[46px] rounded-xl font-bold active:scale-95 transition-all ${
            isCompleted
              ? 'bg-[#236349] dark:bg-[#AAD4AD] text-white dark:text-[#151C18] shadow-sm shadow-[#236349]/30'
              : 'bg-[#202B27] dark:bg-[#26362A] text-[#EEF3E9]'
          }`}
        >
          <ArrowRight className="w-4 h-4" />
          <span className="text-[10px] font-bold">{isCompleted ? 'Next' : 'Skip'}</span>
        </button>
      </div>
    </div>
  );
}
