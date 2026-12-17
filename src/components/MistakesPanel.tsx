import { AlertTriangle, Play, RotateCcw, Trash2, X } from 'lucide-react';
import type { UserProgress } from '../types/puzzle';
import { getWeakestThemes } from '../lib/storage';
import { getThemeLabel } from '../data/themes';

interface MistakesPanelProps {
  open: boolean;
  progress: UserProgress;
  onClose: () => void;
  onPracticeMistake: (puzzleId: string, rating: number) => void;
  onPracticeTheme: (themeId: string) => void;
  onStartMistakeSession: () => void;
  onClearQueue: () => void;
}

export function MistakesPanel({
  open,
  progress,
  onClose,
  onPracticeMistake,
  onPracticeTheme,
  onStartMistakeSession,
  onClearQueue,
}: MistakesPanelProps) {
  if (!open) return null;

  const weakestThemes = getWeakestThemes(progress, 1);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0F0D1A]/60 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Mistake review queue and weaknesses"
    >
      <div
        className="w-full max-w-md h-full bg-white dark:bg-[#1A162B] border-l border-[#7C3AED]/15 dark:border-[#A78BFA]/20 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#7C3AED]/12 dark:border-[#A78BFA]/15 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-rose-500" />
            <h2 className="text-base font-bold text-[#1E1B2E] dark:text-[#F5F3FF]">
              Mistakes & Weaknesses
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close mistakes panel"
            className="p-1.5 rounded-full text-[#5B5478] dark:text-[#A9A2C6] hover:text-[#1E1B2E] dark:hover:text-[#F5F3FF] hover:bg-[#EDE9FE] dark:hover:bg-[#241E3A]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto slim-scroll p-5 space-y-6">
          {/* Weakest Themes */}
          <div>
            <div className="flex items-center gap-1.5 mb-2.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5B5478] dark:text-[#A9A2C6]">
                Weakest Tactical Themes
              </h3>
            </div>

            {weakestThemes.length === 0 ? (
              <p className="text-xs text-[#5B5478] dark:text-[#A9A2C6] rounded-2xl border border-dashed border-[#7C3AED]/20 dark:border-[#A78BFA]/25 p-4">
                Solve more puzzles to surface themes where your accuracy is lowest.
              </p>
            ) : (
              <div className="space-y-2">
                {weakestThemes.map((item) => (
                  <div
                    key={item.theme}
                    className="rounded-2xl border border-[#7C3AED]/14 dark:border-[#A78BFA]/16 bg-[#FAF8FF] dark:bg-[#241E3A] p-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-semibold text-[#1E1B2E] dark:text-[#F5F3FF] truncate">
                          {getThemeLabel(item.theme)}
                        </span>
                        <span className="tabular-nums font-bold text-rose-600 dark:text-rose-400">
                          {item.accuracy}% ({item.solved}/{item.solved + item.failed})
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#EDE9FE] dark:bg-[#0F0D1A] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-rose-500"
                          style={{ width: `${Math.max(4, item.accuracy)}%` }}
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onPracticeTheme(item.theme);
                        onClose();
                      }}
                      className="shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#EDE9FE] dark:bg-[#3B2D6E] hover:bg-[#DDD6FE] dark:hover:bg-[#4C3A8A] text-[#7C3AED] dark:text-[#F5F3FF] transition-colors"
                    >
                      Train
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Mistake Queue */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5B5478] dark:text-[#A9A2C6]">
                Review Queue ({progress.mistakeQueue.length})
              </h3>
              {progress.mistakeQueue.length > 0 && (
                <button
                  type="button"
                  onClick={onClearQueue}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B5478] dark:text-[#A9A2C6] hover:text-rose-500 transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                  Clear
                </button>
              )}
            </div>

            {progress.mistakeQueue.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#7C3AED]/20 dark:border-[#A78BFA]/25 p-5 text-center">
                <p className="text-sm font-semibold text-[#1E1B2E] dark:text-[#F5F3FF]">
                  No missed puzzles waiting!
                </p>
                <p className="text-xs text-[#5B5478] dark:text-[#A9A2C6] mt-1">
                  Any puzzle you miss or reveal automatically lands here until you solve it cleanly.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {progress.mistakeQueue.map((item) => (
                  <div
                    key={item.puzzleId}
                    className="rounded-2xl border border-[#7C3AED]/14 dark:border-[#A78BFA]/16 bg-[#FAF8FF] dark:bg-[#241E3A] p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#1E1B2E] dark:text-[#F5F3FF]">
                          #{item.puzzleId}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums bg-[#EDE9FE] dark:bg-[#3B2D6E] text-[#7C3AED] dark:text-[#F5F3FF]">
                          {item.rating}
                        </span>
                        <span className="text-[11px] text-[#5B5478] dark:text-[#A9A2C6] tabular-nums">
                          {item.attempts} miss{item.attempts === 1 ? '' : 'es'}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {item.themes.slice(0, 3).map((t) => (
                          <span
                            key={t}
                            className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-white dark:bg-[#1A162B] text-[#5B5478] dark:text-[#A9A2C6]"
                          >
                            {getThemeLabel(t)}
                          </span>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onPracticeMistake(item.puzzleId, item.rating);
                        onClose();
                      }}
                      className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#7C3AED] dark:bg-[#A78BFA] text-white dark:text-[#0F0D1A] hover:opacity-90 transition-opacity"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      Retry
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {progress.mistakeQueue.length > 0 && (
          <div className="p-4 border-t border-[#7C3AED]/12 dark:border-[#A78BFA]/15 bg-[#FAF8FF] dark:bg-[#0F0D1A]">
            <button
              type="button"
              onClick={() => {
                onStartMistakeSession();
                onClose();
              }}
              className="w-full py-2.5 rounded-full bg-rose-500 hover:bg-rose-600 text-white text-sm font-bold shadow-sm transition-colors"
            >
              Drill All {progress.mistakeQueue.length} Mistakes
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
