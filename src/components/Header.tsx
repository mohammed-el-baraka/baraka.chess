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
        <radialGradient id="baraka-brand-glow" cx="34%" cy="28%" r="76%">
          <stop offset="0%" stopColor="#236349" />
          <stop offset="100%" stopColor="#202B27" />
        </radialGradient>
      </defs>
      <rect
        x="3"
        y="3"
        width="102"
        height="102"
        rx="26"
        fill="url(#baraka-brand-glow)"
        stroke="#AAD4AD"
        strokeOpacity="0.35"
        strokeWidth="3"
      />
      <rect x="64" y="64" width="28" height="28" rx="8" fill="#4B8062" />
      <rect x="36" y="64" width="28" height="28" rx="6" fill="#184D38" fillOpacity="0.55" />
      <path
        d="M31 82h42v-7.5H31V82zm5.5-12h30l2.8-20.5c4-2.5 7.2-6.8 7.2-12.2 0-8-6.4-14.3-14.5-14.3-3.6 0-6.9 1.3-9.5 3.4L44.5 23 34 34.8l6.8 4.8-3.8 7.7 11.2-1.4-11.7 24.1z"
        fill="#FAFAF7"
      />
      <circle cx="54" cy="34.5" r="2.2" fill="#202B27" />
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
    <header className="sticky top-0 z-30 border-b border-[#E2E6DE] dark:border-[#344237] bg-white/90 dark:bg-[#1C261F]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-3 sm:px-5 h-13 sm:h-14 flex items-center justify-between gap-2">
        {/* Brand */}
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandLogo className="w-8 h-8 shadow-sm shadow-[#236349]/25 rounded-lg" />
          <div className="leading-tight truncate">
            <span className="font-bold tracking-tight text-[#202B27] dark:text-[#EEF3E9] text-base">
              baraka<span className="text-[#236349] dark:text-[#AAD4AD]">.chess</span>
            </span>
            <span className="hidden xl:inline-block ml-2 text-xs font-medium text-[#52605A] dark:text-[#BECABE]">
              Tactics Trainer
            </span>
          </div>
        </div>

        {/* Desktop Mode Switcher (M3 Segmented Pills) */}
        <nav
          aria-label="Training modes"
          className="hidden lg:flex items-center p-1 rounded-full bg-[#EDF3E8]/70 dark:bg-[#151C18]/80 border border-[#E2E6DE] dark:border-[#344237]"
        >
          <button
            type="button"
            onClick={() => onSelectMode('rated')}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
              mode === 'rated'
                ? 'bg-[#236349] dark:bg-[#26362A] text-white dark:text-[#EEF3E9] shadow-xs'
                : 'text-[#52605A] dark:text-[#BECABE] hover:text-[#202B27] dark:hover:text-[#EEF3E9]'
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
                ? 'bg-[#236349] dark:bg-[#26362A] text-white dark:text-[#EEF3E9] shadow-xs'
                : 'text-[#52605A] dark:text-[#BECABE] hover:text-[#202B27] dark:hover:text-[#EEF3E9]'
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
                ? 'bg-[#236349] dark:bg-[#26362A] text-white dark:text-[#EEF3E9] shadow-xs'
                : 'text-[#52605A] dark:text-[#BECABE] hover:text-[#202B27] dark:hover:text-[#EEF3E9]'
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
            className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#EDF3E8] dark:bg-[#202B23] hover:bg-[#BCE1B9] dark:hover:bg-[#26362A] border border-[#E2E6DE] dark:border-[#344237] transition-colors"
          >
            <span className="text-xs sm:text-sm font-bold tabular-nums text-[#202B27] dark:text-[#EEF3E9]">
              {progress.rating}
            </span>
            <span className="h-3.5 w-px bg-[#236349]/25 dark:bg-[#AAD4AD]/25" />
            <span className="flex items-center gap-0.5 text-xs font-bold tabular-nums text-[#95692D] dark:text-[#DBBC7B]">
              <Flame className="w-3.5 h-3.5 fill-current" />
              {progress.streak}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={progress.settings.soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            title={progress.settings.soundEnabled ? 'Mute sound' : 'Unmute sound'}
            className="p-2 rounded-full text-[#52605A] dark:text-[#BECABE] hover:text-[#202B27] dark:hover:text-[#EEF3E9] hover:bg-[#EDF3E8] dark:hover:bg-[#202B23] transition-colors"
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
            className="p-2 rounded-full text-[#52605A] dark:text-[#BECABE] hover:text-[#202B27] dark:hover:text-[#EEF3E9] hover:bg-[#EDF3E8] dark:hover:bg-[#202B23] transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenStats}
            aria-label="Open statistics and backup"
            title="Stats & JSON Backup"
            className="hidden sm:inline-flex p-2 rounded-full text-[#52605A] dark:text-[#BECABE] hover:text-[#202B27] dark:hover:text-[#EEF3E9] hover:bg-[#EDF3E8] dark:hover:bg-[#202B23] transition-colors"
          >
            <BarChart3 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open board and dataset settings"
            title="Board & Dataset Settings"
            className="p-2 rounded-full text-[#52605A] dark:text-[#BECABE] hover:text-[#202B27] dark:hover:text-[#EEF3E9] hover:bg-[#EDF3E8] dark:hover:bg-[#202B23] transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mobile Compact Mode Tabs */}
      <div className="lg:hidden border-t border-[#E2E6DE] dark:border-[#344237] px-3 py-1.5 flex items-center gap-1.5 bg-[#FAFAF7]/95 dark:bg-[#151C18]/95">
        <button
          type="button"
          onClick={() => onSelectMode('rated')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
            mode === 'rated'
              ? 'bg-[#236349] dark:bg-[#26362A] text-white dark:text-[#EEF3E9] shadow-xs'
              : 'text-[#52605A] dark:text-[#BECABE] hover:bg-[#EDF3E8] dark:hover:bg-[#202B23]'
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
              ? 'bg-[#236349] dark:bg-[#26362A] text-white dark:text-[#EEF3E9] shadow-xs'
              : 'text-[#52605A] dark:text-[#BECABE] hover:bg-[#EDF3E8] dark:hover:bg-[#202B23]'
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
              ? 'bg-[#236349] dark:bg-[#26362A] text-white dark:text-[#EEF3E9] shadow-xs'
              : 'text-[#52605A] dark:text-[#BECABE] hover:bg-[#EDF3E8] dark:hover:bg-[#202B23]'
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
