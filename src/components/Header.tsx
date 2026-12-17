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

export function BrandLogo({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 108 108" className={`${className} shrink-0`} aria-hidden="true">
      <defs>
        <radialGradient id="baraka-brand-glow" cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#2E1065" />
          <stop offset="100%" stopColor="#1E1B2E" />
        </radialGradient>
      </defs>
      <rect
        x="3"
        y="3"
        width="102"
        height="102"
        rx="26"
        fill="url(#baraka-brand-glow)"
        stroke="#A78BFA"
        strokeOpacity="0.35"
        strokeWidth="3"
      />
      <rect x="64" y="64" width="28" height="28" rx="8" fill="#A78BFA" />
      <rect x="36" y="64" width="28" height="28" rx="6" fill="#3B2D6E" fillOpacity="0.4" />
      <path
        d="M31 82h42v-7.5H31V82zm5.5-12h30l2.8-20.5c4-2.5 7.2-6.8 7.2-12.2 0-8-6.4-14.3-14.5-14.3-3.6 0-6.9 1.3-9.5 3.4L44.5 23 34 34.8l6.8 4.8-3.8 7.7 11.2-1.4-11.7 24.1z"
        fill="#F5F3FF"
      />
      <circle cx="54" cy="34.5" r="2.2" fill="#1E1B2E" />
    </svg>
  );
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
    <header className="sticky top-0 z-30 border-b border-[#7C3AED]/12 dark:border-[#A78BFA]/14 bg-white/90 dark:bg-[#1A162B]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-3 sm:px-5 h-13 sm:h-14 flex items-center justify-between gap-2">
        {/* Brand */}
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandLogo className="w-8 h-8 shadow-sm shadow-[#7C3AED]/25 rounded-lg" />
          <div className="leading-tight truncate">
            <span className="font-bold tracking-tight text-[#1E1B2E] dark:text-[#F5F3FF] text-base">
              baraka<span className="text-[#7C3AED] dark:text-[#A78BFA]">.chess</span>
            </span>
            <span className="hidden xl:inline-block ml-2 text-xs font-medium text-[#5B5478] dark:text-[#A9A2C6]">
              Tactics Trainer
            </span>
          </div>
        </div>

        {/* Desktop Mode Switcher (M3 Segmented Pills) */}
        <nav
          aria-label="Training modes"
          className="hidden lg:flex items-center p-1 rounded-full bg-[#EDE9FE]/70 dark:bg-[#0F0D1A]/80 border border-[#7C3AED]/15 dark:border-[#A78BFA]/15"
        >
          <button
            type="button"
            onClick={() => onSelectMode('rated')}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
              mode === 'rated'
                ? 'bg-[#7C3AED] dark:bg-[#3B2D6E] text-white dark:text-[#F5F3FF] shadow-xs'
                : 'text-[#5B5478] dark:text-[#A9A2C6] hover:text-[#1E1B2E] dark:hover:text-[#F5F3FF]'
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
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
              mode === 'custom'
                ? 'bg-[#7C3AED] dark:bg-[#3B2D6E] text-white dark:text-[#F5F3FF] shadow-xs'
                : 'text-[#5B5478] dark:text-[#A9A2C6] hover:text-[#1E1B2E] dark:hover:text-[#F5F3FF]'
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
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
              mode === 'mistakes'
                ? 'bg-[#7C3AED] dark:bg-[#3B2D6E] text-white dark:text-[#F5F3FF] shadow-xs'
                : 'text-[#5B5478] dark:text-[#A9A2C6] hover:text-[#1E1B2E] dark:hover:text-[#F5F3FF]'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Mistakes
            {mistakeCount > 0 && (
              <span
                className={`ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-bold tabular-nums ${
                  mode === 'mistakes'
                    ? 'bg-white/20 text-white'
                    : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                }`}
              >
                {mistakeCount}
              </span>
            )}
          </button>
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenStats}
            title="View puzzle rating and stats"
            className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#EDE9FE] dark:bg-[#241E3A] hover:bg-[#DDD6FE] dark:hover:bg-[#3B2D6E] border border-[#7C3AED]/15 dark:border-[#A78BFA]/20 transition-colors"
          >
            <span className="text-xs sm:text-sm font-bold tabular-nums text-[#1E1B2E] dark:text-[#F5F3FF]">
              {progress.rating}
            </span>
            <span className="h-3.5 w-px bg-[#7C3AED]/25 dark:bg-[#A78BFA]/25" />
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
            className="p-2 rounded-full text-[#5B5478] dark:text-[#A9A2C6] hover:text-[#1E1B2E] dark:hover:text-[#F5F3FF] hover:bg-[#EDE9FE] dark:hover:bg-[#241E3A] transition-colors"
          >
            {progress.settings.soundEnabled ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4 opacity-55" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            title={isDark ? 'Light mode' : 'Dark mode'}
            className="p-2 rounded-full text-[#5B5478] dark:text-[#A9A2C6] hover:text-[#1E1B2E] dark:hover:text-[#F5F3FF] hover:bg-[#EDE9FE] dark:hover:bg-[#241E3A] transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenStats}
            aria-label="Open statistics and backup"
            title="Stats & JSON Backup"
            className="hidden sm:inline-flex p-2 rounded-full text-[#5B5478] dark:text-[#A9A2C6] hover:text-[#1E1B2E] dark:hover:text-[#F5F3FF] hover:bg-[#EDE9FE] dark:hover:bg-[#241E3A] transition-colors"
          >
            <BarChart3 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open board and dataset settings"
            title="Board & Dataset Settings"
            className="p-2 rounded-full text-[#5B5478] dark:text-[#A9A2C6] hover:text-[#1E1B2E] dark:hover:text-[#F5F3FF] hover:bg-[#EDE9FE] dark:hover:bg-[#241E3A] transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mobile Compact Mode Tabs */}
      <div className="lg:hidden border-t border-[#7C3AED]/10 dark:border-[#A78BFA]/12 px-3 py-1.5 flex items-center gap-1.5 bg-[#FAF8FF]/95 dark:bg-[#0F0D1A]/95">
        <button
          type="button"
          onClick={() => onSelectMode('rated')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
            mode === 'rated'
              ? 'bg-[#7C3AED] dark:bg-[#3B2D6E] text-white dark:text-[#F5F3FF] shadow-xs'
              : 'text-[#5B5478] dark:text-[#A9A2C6] hover:bg-[#EDE9FE] dark:hover:bg-[#241E3A]'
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
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
            mode === 'custom'
              ? 'bg-[#7C3AED] dark:bg-[#3B2D6E] text-white dark:text-[#F5F3FF] shadow-xs'
              : 'text-[#5B5478] dark:text-[#A9A2C6] hover:bg-[#EDE9FE] dark:hover:bg-[#241E3A]'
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
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
            mode === 'mistakes'
              ? 'bg-[#7C3AED] dark:bg-[#3B2D6E] text-white dark:text-[#F5F3FF] shadow-xs'
              : 'text-[#5B5478] dark:text-[#A9A2C6] hover:bg-[#EDE9FE] dark:hover:bg-[#241E3A]'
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
