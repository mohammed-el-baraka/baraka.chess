import {
  BarChart3,
  Flame,
  Home,
  Moon,
  Palette,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { TrainingMode, UserProgress } from '../types/puzzle';
import { LANGUAGE_OPTIONS, UI_STRINGS, type AppLanguage } from '../lib/i18n';

export type AppView = 'lobby' | 'trainer';

interface HeaderProps {
  view: AppView;
  mode: TrainingMode;
  progress: UserProgress;
  onGoLobby: () => void;
  onSelectMode: (mode: TrainingMode) => void;
  onOpenFilter: () => void;
  onOpenMistakes: () => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
  onToggleSound: () => void;
  onToggleTheme: () => void;
  onCycleLanguage: () => void;
}

export function BrandLogo({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <img
      src={`${import.meta.env.BASE_URL}icon-192.png`}
      alt="Barkok Chess logo"
      className={`${className} shrink-0 object-contain select-none`}
    />
  );
}

export function Header({
  view,
  mode,
  progress,
  onGoLobby,
  onSelectMode,
  onOpenFilter,
  onOpenMistakes,
  onOpenStats,
  onOpenSettings,
  onToggleSound,
  onToggleTheme,
  onCycleLanguage,
}: HeaderProps) {
  const mistakeCount = progress.mistakeQueue.length;
  const isDark = progress.settings.themeMode === 'dark';
  const isLobby = view === 'lobby';
  const lang: AppLanguage = progress.settings.language || 'en';
  const ui = UI_STRINGS[lang];
  const langBadge = LANGUAGE_OPTIONS.find((l) => l.id === lang)?.short ?? 'EN';

  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E6DE] dark:border-[#344237] bg-white/95 dark:bg-[#1C261F]/95">
      <div className="max-w-7xl mx-auto px-3 sm:px-5 h-13 sm:h-14 flex items-center justify-between gap-2">
        {/* Brand (click returns to Lobby) */}
        <button
          type="button"
          onClick={onGoLobby}
          title={ui.lobbyNav}
          className="flex items-center gap-2.5 min-w-0 group focus:outline-none"
        >
          <BrandLogo className="w-8 h-8 transition-transform group-hover:scale-105" />
          <div className="leading-tight truncate text-start">
            <span className="font-extrabold tracking-tight text-[#202B27] dark:text-[#EEF3E9] text-base">
              {lang === 'ar' ? (
                <>
                  شطرنج <span className="text-[#236349] dark:text-[#AAD4AD]">برقوق</span>
                </>
              ) : (
                <>
                  Barkok<span className="text-[#236349] dark:text-[#AAD4AD]"> Chess</span>
                </>
              )}
            </span>
            <span className="hidden xl:inline-block ms-2 text-xs font-medium text-[#52605A] dark:text-[#BECABE]">
              {ui.appTagline}
            </span>
          </div>
        </button>

        {/* Desktop Mode Switcher */}
        <nav
          aria-label="Navigation and training modes"
          className="hidden lg:flex items-center p-1 rounded-full bg-[#EDF3E8]/70 dark:bg-[#151C18]/80 border border-[#E2E6DE] dark:border-[#344237]"
        >
          <button
            type="button"
            onClick={onGoLobby}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
              isLobby
                ? 'bg-[#236349] dark:bg-[#26362A] text-white dark:text-[#EEF3E9] shadow-xs'
                : 'text-[#52605A] dark:text-[#BECABE] hover:text-[#202B27] dark:hover:text-[#EEF3E9]'
            }`}
          >
            <Home className="w-3.5 h-3.5" />
            {ui.lobbyNav}
          </button>

          <button
            type="button"
            onClick={() => onSelectMode('rated')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
              !isLobby && mode === 'rated'
                ? 'bg-[#236349] dark:bg-[#26362A] text-white dark:text-[#EEF3E9] shadow-xs'
                : 'text-[#52605A] dark:text-[#BECABE] hover:text-[#202B27] dark:hover:text-[#EEF3E9]'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            {ui.ratedNav}
          </button>

          <button
            type="button"
            onClick={() => {
              if (!isLobby && mode === 'custom') onOpenFilter();
              else onSelectMode('custom');
            }}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
              !isLobby && mode === 'custom'
                ? 'bg-[#236349] dark:bg-[#26362A] text-white dark:text-[#EEF3E9] shadow-xs'
                : 'text-[#52605A] dark:text-[#BECABE] hover:text-[#202B27] dark:hover:text-[#EEF3E9]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {ui.themesNav}
          </button>

          <button
            type="button"
            onClick={() => {
              if (!isLobby && mode === 'mistakes') onOpenMistakes();
              else onSelectMode('mistakes');
            }}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
              !isLobby && mode === 'mistakes'
                ? 'bg-[#236349] dark:bg-[#26362A] text-white dark:text-[#EEF3E9] shadow-xs'
                : 'text-[#52605A] dark:text-[#BECABE] hover:text-[#202B27] dark:hover:text-[#EEF3E9]'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {ui.mistakesNav}
            {mistakeCount > 0 && (
              <span
                className={`ms-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-bold tabular-nums ${
                  !isLobby && mode === 'mistakes'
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
        <div className="flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={onOpenStats}
            className="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-full bg-[#EDF3E8] dark:bg-[#202B23] hover:bg-[#BCE1B9] dark:hover:bg-[#26362A] border border-[#E2E6DE] dark:border-[#344237] transition-colors"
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

          {/* 1-Tap EN / FR / AR Language Pill */}
          <button
            type="button"
            onClick={onCycleLanguage}
            title={ui.languageLabel}
            className="px-2.5 py-1.5 rounded-full text-xs font-extrabold bg-[#EDF3E8] dark:bg-[#26362A] text-[#236349] dark:text-[#AAD4AD] border border-[#236349]/20 dark:border-[#AAD4AD]/25 hover:opacity-90 transition-opacity"
          >
            {langBadge}
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label="Toggle sound"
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
            aria-label="Toggle theme"
            className="p-2 rounded-full text-[#52605A] dark:text-[#BECABE] hover:text-[#202B27] dark:hover:text-[#EEF3E9] hover:bg-[#EDF3E8] dark:hover:bg-[#202B23] transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenStats}
            aria-label="Stats"
            className="hidden sm:inline-flex p-2 rounded-full text-[#52605A] dark:text-[#BECABE] hover:text-[#202B27] dark:hover:text-[#EEF3E9] hover:bg-[#EDF3E8] dark:hover:bg-[#202B23] transition-colors"
          >
            <BarChart3 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={ui.settingsTitle}
            title={ui.settingsTitle}
            className="p-2 rounded-full text-[#236349] dark:text-[#AAD4AD] hover:bg-[#EDF3E8] dark:hover:bg-[#202B23] transition-colors"
          >
            <Palette className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mobile Compact Mode Tabs */}
      <div className="lg:hidden border-t border-[#E2E6DE] dark:border-[#344237] px-2.5 py-1.5 flex items-center gap-1 bg-[#FAFAF7]/95 dark:bg-[#151C18]/95">
        <button
          type="button"
          onClick={onGoLobby}
          className={`flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
            isLobby
              ? 'bg-[#236349] dark:bg-[#26362A] text-white dark:text-[#EEF3E9] shadow-xs'
              : 'text-[#52605A] dark:text-[#BECABE] hover:bg-[#EDF3E8] dark:hover:bg-[#202B23]'
          }`}
        >
          <Home className="w-3.5 h-3.5" />
          {ui.lobbyNav}
        </button>

        <button
          type="button"
          onClick={() => onSelectMode('rated')}
          className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-full text-xs font-semibold transition-all ${
            !isLobby && mode === 'rated'
              ? 'bg-[#236349] dark:bg-[#26362A] text-white dark:text-[#EEF3E9] shadow-xs'
              : 'text-[#52605A] dark:text-[#BECABE] hover:bg-[#EDF3E8] dark:hover:bg-[#202B23]'
          }`}
        >
          <Trophy className="w-3.5 h-3.5" />
          {ui.ratedNav}
        </button>

        <button
          type="button"
          onClick={() => {
            if (!isLobby && mode === 'custom') onOpenFilter();
            else onSelectMode('custom');
          }}
          className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-full text-xs font-semibold transition-all ${
            !isLobby && mode === 'custom'
              ? 'bg-[#236349] dark:bg-[#26362A] text-white dark:text-[#EEF3E9] shadow-xs'
              : 'text-[#52605A] dark:text-[#BECABE] hover:bg-[#EDF3E8] dark:hover:bg-[#202B23]'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          {ui.themesNav}
        </button>

        <button
          type="button"
          onClick={() => {
            if (!isLobby && mode === 'mistakes') onOpenMistakes();
            else onSelectMode('mistakes');
          }}
          className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-full text-xs font-semibold transition-all ${
            !isLobby && mode === 'mistakes'
              ? 'bg-[#236349] dark:bg-[#26362A] text-white dark:text-[#EEF3E9] shadow-xs'
              : 'text-[#52605A] dark:text-[#BECABE] hover:bg-[#EDF3E8] dark:hover:bg-[#202B23]'
          }`}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {ui.mistakesNav}
          {mistakeCount > 0 && (
            <span
              className={`px-1 rounded-full text-[10px] font-bold tabular-nums ${
                !isLobby && mode === 'mistakes'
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
