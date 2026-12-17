import {
  BarChart3,
  Flame,
  Moon,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { TrainingMode, UserProgress } from '../types/puzzle';

interface HeaderProps {
  mode: TrainingMode;
  progress: UserProgress;
  onSelectMode: (mode: TrainingMode) => void;
  onOpenFilter: () => void;
  onOpenMistakes: () => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
  onToggleSound: () => void;
  onToggleTheme: () => void;
}

export function Header({
  mode,
  progress,
  onSelectMode,
  onOpenFilter,
  onOpenMistakes,
  onOpenStats,
  onOpenSettings,
  onToggleSound,
  onToggleTheme,
}: HeaderProps) {
  const mistakeCount = progress.mistakeQueue.length;
  const isDark = progress.settings.themeMode === 'dark';

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/90 dark:bg-[#13161c]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-3 sm:px-5 h-13 sm:h-14 flex items-center justify-between gap-2">
        {/* Brand */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center shadow-sm shadow-emerald-500/25 shrink-0">
            <svg viewBox="0 0 24 24" className="w-5 h-5 text-white fill-current" aria-hidden="true">
              <path d="M7 20h10v-2H7v2zm1.5-3.5h7l1-6.5c1.2-.8 2-2.2 2-3.8C18.5 3.8 16.6 2 14.2 2c-1 0-2 .4-2.7 1L9 2.5 6.3 5.7l1.9 1.4-1.2 2.4 3.2-.4-1.7 7.4z" />
            </svg>
          </div>
          <div className="leading-tight truncate">
            <span className="font-bold tracking-tight text-zinc-900 dark:text-zinc-100 text-base">
              Chessy
            </span>
            <span className="hidden xl:inline-block ml-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Tactics Trainer
            </span>
          </div>
        </div>

        {/* Desktop Mode Switcher */}
        <nav
          aria-label="Training modes"
          className="hidden lg:flex items-center p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-zinc-800"
        >
          <button
            type="button"
            onClick={() => onSelectMode('rated')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              mode === 'rated'
                ? 'bg-white dark:bg-zinc-800 text-emerald-600 dark:text-emerald-400 shadow-sm'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            Rated Adaptive
          </button>

          <button
            type="button"
            onClick={() => {
              if (mode === 'custom') onOpenFilter();
              else onSelectMode('custom');
            }}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              mode === 'custom'
                ? 'bg-white dark:bg-zinc-800 text-emerald-600 dark:text-emerald-400 shadow-sm'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Themes & Rating
          </button>

          <button
            type="button"
            onClick={() => {
              if (mode === 'mistakes') onOpenMistakes();
              else onSelectMode('mistakes');
            }}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              mode === 'mistakes'
                ? 'bg-white dark:bg-zinc-800 text-emerald-600 dark:text-emerald-400 shadow-sm'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Mistakes
            {mistakeCount > 0 && (
              <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-bold tabular-nums bg-rose-500/15 text-rose-600 dark:text-rose-400">
                {mistakeCount}
              </span>
            )}
          </button>
        </nav>

        {/* Right Controls: Rating Pill + Utility Icons */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenStats}
            title="View puzzle rating and stats"
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-800/80 hover:bg-zinc-200/80 dark:hover:bg-zinc-800 border border-zinc-200/70 dark:border-zinc-700/70 transition-colors"
          >
            <span className="text-xs sm:text-sm font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
              {progress.rating}
            </span>
            <span className="h-3.5 w-px bg-zinc-300 dark:bg-zinc-700" />
            <span className="flex items-center gap-0.5 text-xs font-bold tabular-nums text-amber-600 dark:text-amber-400">
              <Flame className="w-3.5 h-3.5 fill-current" />
              {progress.streak}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={progress.settings.soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            title={progress.settings.soundEnabled ? 'Mute sound' : 'Unmute sound'}
            className="p-2 rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            {progress.settings.soundEnabled ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4 text-zinc-400 dark:text-zinc-600" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            title={isDark ? 'Light mode' : 'Dark mode'}
            className="p-2 rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenStats}
            aria-label="Open statistics and backup"
            title="Stats & JSON Backup"
            className="hidden sm:inline-flex p-2 rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <BarChart3 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open board and dataset settings"
            title="Board & Dataset Settings"
            className="p-2 rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mobile Compact Mode Tabs */}
      <div className="lg:hidden border-t border-zinc-200/70 dark:border-zinc-800/70 px-3 py-1.5 flex items-center gap-1.5 bg-zinc-50/80 dark:bg-[#101217]/90">
        <button
          type="button"
          onClick={() => onSelectMode('rated')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            mode === 'rated'
              ? 'bg-emerald-500 text-white shadow-sm'
              : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/60 dark:hover:bg-zinc-800'
          }`}
        >
          <Trophy className="w-3.5 h-3.5" />
          Rated
        </button>

        <button
          type="button"
          onClick={() => {
            if (mode === 'custom') onOpenFilter();
            else onSelectMode('custom');
          }}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            mode === 'custom'
              ? 'bg-emerald-500 text-white shadow-sm'
              : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/60 dark:hover:bg-zinc-800'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Themes
        </button>

        <button
          type="button"
          onClick={() => {
            if (mode === 'mistakes') onOpenMistakes();
            else onSelectMode('mistakes');
          }}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            mode === 'mistakes'
              ? 'bg-emerald-500 text-white shadow-sm'
              : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/60 dark:hover:bg-zinc-800'
          }`}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Mistakes
          {mistakeCount > 0 && (
            <span
              className={`px-1.5 rounded-full text-[10px] font-bold tabular-nums ${
                mode === 'mistakes'
                  ? 'bg-white/25 text-white'
                  : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
              }`}
            >
              {mistakeCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
