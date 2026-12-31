import {
  ArrowRight,
  BarChart3,
  Crown,
  Download,
  Flame,
  Layers,
  Palette,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import type { BoardThemeId, PuzzleManifest, UserProgress } from '../types/puzzle';
import { getThemeDescription, getThemeLabel } from '../data/themes';
import { UI_STRINGS, type AppLanguage } from '../lib/i18n';
import { BarkokMascot } from './BarkokMascot';

interface LobbyProps {
  progress: UserProgress;
  manifest: PuzzleManifest | null;
  hasActivePuzzle: boolean;
  onPlayRated: () => void;
  onOpenThemes: () => void;
  onPlayMistakes: () => void;
  onPracticeTheme: (themeId: string) => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
}

const QUICK_DRILLS = [
  { id: 'mateIn1' },
  { id: 'mateIn2' },
  { id: 'fork' },
  { id: 'pin' },
  { id: 'sacrifice' },
  { id: 'backRankMate' },
  { id: 'underPromotion' },
  { id: 'endgame' },
] as const;

const BOARD_SWATCHES: Record<BoardThemeId, { label: string; light: string; dark: string }> = {
  forest: { label: 'Forest', light: '#EDF3E8', dark: '#4B8062' },
  walnut: { label: 'Walnut', light: '#EADBC8', dark: '#A87C56' },
  slate: { label: 'Slate', light: '#DCE3EC', dark: '#6E85A1' },
  amethyst: { label: 'Amethyst', light: '#F3EFFD', dark: '#A78BFA' },
  marble: { label: 'Marble', light: '#F1F2F6', dark: '#8A95A5' },
  obsidian: { label: 'Obsidian', light: '#9CA3AF', dark: '#374151' },
};

function getRankInfo(
  rating: number,
  lang: AppLanguage,
): { title: string; nextMilestone: number; progressPct: number } {
  const caps = [1000, 1200, 1400, 1600, 1800, 2000, 2400];
  const titles = UI_STRINGS[lang].ranks;
  for (let i = 0; i < caps.length; i++) {
    const cap = caps[i];
    if (rating < cap) {
      const floor = i === 0 ? 600 : caps[i - 1];
      const pct = Math.max(4, Math.min(100, Math.round(((rating - floor) / (cap - floor)) * 100)));
      return { title: titles[i], nextMilestone: cap, progressPct: pct };
    }
  }
  return { title: titles[6], nextMilestone: 2600, progressPct: 100 };
}

function getSolvedTodayCount(progress: UserProgress): number {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const cutoff = startOfDay.getTime();
  return Object.values(progress.solvedIds).filter((rec) => rec.solvedAt >= cutoff).length;
}

function getWeakestTheme(
  progress: UserProgress,
): { id: string; accuracy: number; total: number } | null {
  const entries = Object.entries(progress.themeStats)
    .map(([id, stat]) => {
      const total = stat.solved + stat.failed;
      return { id, total, accuracy: total > 0 ? Math.round((stat.solved / total) * 100) : 100 };
    })
    .filter((entry) => entry.total >= 2)
    .sort((a, b) => a.accuracy - b.accuracy || b.total - a.total);
  return entries[0] ?? null;
}

export function Lobby({
  progress,
  manifest,
  hasActivePuzzle,
  onPlayRated,
  onOpenThemes,
  onPlayMistakes,
  onPracticeTheme,
  onOpenStats,
  onOpenSettings,
}: LobbyProps) {
  const lang: AppLanguage = progress.settings.language || 'en';
  const ui = UI_STRINGS[lang];
  const attempts = progress.totalSolved + progress.totalFailed;
  const accuracy = attempts > 0 ? Math.round((progress.totalSolved / attempts) * 100) : null;
  const mistakeCount = progress.mistakeQueue.length;
  const solvedToday = getSolvedTodayCount(progress);
  const dailyGoal = 3;
  const dailyPct = Math.min(100, Math.round((solvedToday / dailyGoal) * 100));
  const rank = getRankInfo(progress.rating, lang);
  const weakest = getWeakestTheme(progress);
  const boardSwatch = BOARD_SWATCHES[progress.settings.boardTheme] ?? BOARD_SWATCHES.forest;
  const totalPuzzles = manifest?.totalPuzzles ?? 12201;
  const shardCount = manifest?.shards.length ?? 16;

  return (
    <div className="flex-1 overflow-y-auto slim-scroll">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-9 space-y-6 sm:space-y-8">
        {/* Hero Card featuring Coach Barkok */}
        <section className="relative overflow-hidden rounded-3xl border border-[#E2E6DE] dark:border-[#344237] bg-white dark:bg-[#1C261F] shadow-sm">
          <div
            aria-hidden="true"
            className="hidden sm:block pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full opacity-35 dark:opacity-25 blur-3xl"
            style={{
              background:
                'radial-gradient(circle, rgba(35,99,73,0.55) 0%, rgba(75,128,98,0.22) 55%, transparent 75%)',
            }}
          />

          <div className="relative p-5 sm:p-8 lg:p-9 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="flex items-center gap-4">
                <BarkokMascot mood="happy" size={76} />
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#FAF3E7] dark:bg-[#26362A] text-[#95692D] dark:text-[#DBBC7B] border border-[#95692D]/20 dark:border-[#DBBC7B]/25">
                    <Crown className="w-3 h-3" />
                    {rank.title}
                  </div>
                  <h1 className="mt-1 text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-[#202B27] dark:text-[#EEF3E9]">
                    {lang === 'ar' ? (
                      <>
                        شطرنج <span className="text-[#236349] dark:text-[#AAD4AD]">برقوق</span>
                      </>
                    ) : (
                      <>
                        Barkok<span className="text-[#236349] dark:text-[#AAD4AD]"> Chess</span>
                      </>
                    )}
                  </h1>
                </div>
              </div>

              <p className="text-sm sm:text-base text-[#52605A] dark:text-[#BECABE] max-w-xl leading-relaxed">
                {ui.heroPitch}
              </p>

              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
                <button
                  type="button"
                  onClick={onPlayRated}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#236349] hover:bg-[#184D38] dark:bg-[#AAD4AD] dark:hover:bg-[#C4E6C2] text-white dark:text-[#151C18] text-sm font-extrabold shadow-md shadow-[#236349]/25 transition-all active:scale-[0.98]"
                >
                  <Swords className="w-4 h-4" />
                  {hasActivePuzzle ? ui.continueRatedCta : ui.playRatedCta}
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </button>

                <button
                  type="button"
                  onClick={onOpenThemes}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#EDF3E8] hover:bg-[#BCE1B9] dark:bg-[#202B23] dark:hover:bg-[#26362A] text-[#202B27] dark:text-[#EEF3E9] border border-[#E2E6DE] dark:border-[#344237] text-sm font-bold transition-colors"
                >
                  <SlidersHorizontal className="w-4 h-4 text-[#236349] dark:text-[#AAD4AD]" />
                  {ui.pickThemesCta}
                </button>

                <a
                  href="https://github.com/mohammed-el-baraka/barkok-chess/releases/latest"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-full text-xs font-bold text-[#52605A] dark:text-[#BECABE] hover:text-[#236349] dark:hover:text-[#AAD4AD] hover:bg-[#EDF3E8]/70 dark:hover:bg-[#202B23] transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  {ui.androidApkCta}
                </a>
              </div>
            </div>

            {/* Live Player Profile & 3-Puzzle Daily Goal Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-[#E2E6DE] dark:border-[#344237] bg-[#FAFAF7] dark:bg-[#151C18]/90 p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#63716A] dark:text-[#A5B4A5]">
                      {ui.tacticalRating}
                    </p>
                    <div className="mt-0.5 flex items-baseline gap-2">
                      <span className="text-4xl font-black tabular-nums tracking-tight text-[#202B27] dark:text-[#EEF3E9]">
                        {progress.rating}
                      </span>
                      <span className="text-xs font-semibold text-[#52605A] dark:text-[#BECABE]">
                        Elo
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenStats}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold bg-[#EDF3E8] dark:bg-[#26362A] text-[#236349] dark:text-[#AAD4AD]"
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    {ui.statsBtn}
                  </button>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="text-[#52605A] dark:text-[#BECABE]">
                      {ui.nextMilestone}: {rank.nextMilestone}
                    </span>
                    <span className="tabular-nums text-[#236349] dark:text-[#AAD4AD]">
                      {rank.progressPct}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EDF3E8] dark:bg-[#202B23] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#236349] dark:bg-[#AAD4AD] transition-all duration-500"
                      style={{ width: `${rank.progressPct}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div className="rounded-xl border border-[#E2E6DE] dark:border-[#344237] bg-white dark:bg-[#1C261F] p-2.5 text-center">
                    <div className="flex items-center justify-center gap-1 text-[#95692D] dark:text-[#DBBC7B]">
                      <Flame className="w-3.5 h-3.5 fill-current" />
                      <span className="text-base font-black tabular-nums">{progress.streak}</span>
                    </div>
                    <p className="text-[10px] font-semibold text-[#63716A] dark:text-[#A5B4A5] mt-0.5">
                      {ui.streakLabel} ({ui.bestLabel} {progress.bestStreak})
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E2E6DE] dark:border-[#344237] bg-white dark:bg-[#1C261F] p-2.5 text-center">
                    <p className="text-base font-black tabular-nums text-[#202B27] dark:text-[#EEF3E9]">
                      {accuracy !== null ? `${accuracy}%` : '—'}
                    </p>
                    <p className="text-[10px] font-semibold text-[#63716A] dark:text-[#A5B4A5] mt-0.5">
                      {ui.accuracyLabel} ({progress.totalSolved})
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E2E6DE] dark:border-[#344237] bg-white dark:bg-[#1C261F] p-2.5 text-center">
                    <p className="text-base font-black tabular-nums text-[#236349] dark:text-[#AAD4AD]">
                      {solvedToday}/{dailyGoal}
                    </p>
                    <p className="text-[10px] font-semibold text-[#63716A] dark:text-[#A5B4A5] mt-0.5">
                      {ui.todayGoalLabel} ({dailyPct}%)
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Training Modes Arena */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#63716A] dark:text-[#A5B4A5]">
              {ui.chooseModeHeading}
            </h2>
            <span className="text-xs font-medium text-[#63716A] dark:text-[#A5B4A5] tabular-nums">
              {ui.verifiedPuzzlesCount(totalPuzzles.toLocaleString(), shardCount)}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={onPlayRated}
              className="group text-start rounded-2xl border border-[#E2E6DE] dark:border-[#344237] hover:border-[#236349] dark:hover:border-[#AAD4AD] bg-white dark:bg-[#1C261F] p-5 transition-all hover:shadow-md flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="w-10 h-10 rounded-xl bg-[#EDF3E8] dark:bg-[#26362A] text-[#236349] dark:text-[#AAD4AD] flex items-center justify-center">
                    <Trophy className="w-5 h-5" />
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EDF3E8] dark:bg-[#202B23] text-[#236349] dark:text-[#AAD4AD] tabular-nums">
                    ~{progress.rating} Elo
                  </span>
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#202B27] dark:text-[#EEF3E9]">
                    {ui.ratedArenaTitle}
                  </h3>
                  <p className="mt-1 text-xs text-[#52605A] dark:text-[#BECABE] leading-relaxed">
                    {ui.ratedArenaDesc}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs font-bold text-[#236349] dark:text-[#AAD4AD]">
                <span>{ui.startRatedRun}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenThemes}
              className="group text-start rounded-2xl border border-[#E2E6DE] dark:border-[#344237] hover:border-[#236349] dark:hover:border-[#AAD4AD] bg-white dark:bg-[#1C261F] p-5 transition-all hover:shadow-md flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="w-10 h-10 rounded-xl bg-[#EDF3E8] dark:bg-[#26362A] text-[#4B8062] dark:text-[#BCE1B9] flex items-center justify-center">
                    <Target className="w-5 h-5" />
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EDF3E8] dark:bg-[#202B23] text-[#52605A] dark:text-[#BECABE]">
                    {ui.motifsCountBadge}
                  </span>
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#202B27] dark:text-[#EEF3E9]">
                    {ui.themesArenaTitle}
                  </h3>
                  <p className="mt-1 text-xs text-[#52605A] dark:text-[#BECABE] leading-relaxed">
                    {ui.themesArenaDesc}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs font-bold text-[#236349] dark:text-[#AAD4AD]">
                <span>{ui.openFilterLab}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </div>
            </button>

            <button
              type="button"
              onClick={onPlayMistakes}
              className="group text-start rounded-2xl border border-[#E2E6DE] dark:border-[#344237] hover:border-[#95692D] dark:hover:border-[#DBBC7B] bg-white dark:bg-[#1C261F] p-5 transition-all hover:shadow-md flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="w-10 h-10 rounded-xl bg-[#FAF3E7] dark:bg-[#26362A] text-[#95692D] dark:text-[#DBBC7B] flex items-center justify-center">
                    <RotateCcw className="w-5 h-5" />
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                      mistakeCount > 0
                        ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                        : 'bg-[#FAF3E7] dark:bg-[#202B23] text-[#95692D] dark:text-[#DBBC7B]'
                    }`}
                  >
                    {mistakeCount > 0 ? ui.toReviewBadge(mistakeCount) : ui.allClearBadge}
                  </span>
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#202B27] dark:text-[#EEF3E9]">
                    {ui.mistakesArenaTitle}
                  </h3>
                  <p className="mt-1 text-xs text-[#52605A] dark:text-[#BECABE] leading-relaxed">
                    {weakest
                      ? ui.mistakesArenaFocus(getThemeLabel(weakest.id, lang), weakest.accuracy)
                      : ui.mistakesArenaDescDefault}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs font-bold text-[#95692D] dark:text-[#DBBC7B]">
                <span>{mistakeCount > 0 ? ui.drillMissedCta : ui.viewQueueCta}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </div>
            </button>
          </div>
        </section>

        {/* Quick-Launch Tactical Motifs */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#63716A] dark:text-[#A5B4A5] flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-[#95692D] dark:text-[#DBBC7B]" />
              {ui.quickDrillsHeading}
            </h2>
            <button
              type="button"
              onClick={onOpenThemes}
              className="text-xs font-bold text-[#236349] dark:text-[#AAD4AD] hover:underline"
            >
              {ui.allThemesLink}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
            {QUICK_DRILLS.map((drill) => {
              const count = manifest?.themes[drill.id];
              const stat = progress.themeStats[drill.id];
              const total = stat ? stat.solved + stat.failed : 0;
              const acc = total > 0 ? Math.round((stat.solved / total) * 100) : null;

              return (
                <button
                  key={drill.id}
                  type="button"
                  onClick={() => onPracticeTheme(drill.id)}
                  title={getThemeDescription(drill.id, lang)}
                  className="group text-start rounded-2xl border border-[#E2E6DE] dark:border-[#344237] hover:border-[#236349] dark:hover:border-[#AAD4AD] bg-white dark:bg-[#1C261F] hover:bg-[#EDF3E8]/55 dark:hover:bg-[#202B23] px-4 py-3.5 transition-all"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#4B8062] dark:text-[#AAD4AD]">
                      {ui.coachName}
                    </span>
                    {acc !== null ? (
                      <span className="text-[10px] font-bold tabular-nums text-[#95692D] dark:text-[#DBBC7B]">
                        {acc}%
                      </span>
                    ) : count ? (
                      <span className="text-[10px] font-semibold tabular-nums text-[#63716A] dark:text-[#A5B4A5]">
                        {count.toLocaleString()}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-sm font-bold text-[#202B27] dark:text-[#EEF3E9] truncate">
                    {getThemeLabel(drill.id, lang)}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Craft & Utility Footer Bar */}
        <section className="rounded-2xl border border-[#E2E6DE] dark:border-[#344237] bg-white dark:bg-[#1C261F] px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#FAFAF7] dark:bg-[#151C18] border border-[#E2E6DE] dark:border-[#344237] hover:border-[#236349] dark:hover:border-[#AAD4AD] transition-colors"
            >
              <span className="grid grid-cols-2 w-5 h-5 rounded overflow-hidden border border-black/15 shrink-0">
                <span style={{ backgroundColor: boardSwatch.light }} />
                <span style={{ backgroundColor: boardSwatch.dark }} />
                <span style={{ backgroundColor: boardSwatch.dark }} />
                <span style={{ backgroundColor: boardSwatch.light }} />
              </span>
              <span className="text-xs font-bold text-[#202B27] dark:text-[#EEF3E9]">
                {ui.boardFooterLabel(boardSwatch.label)}
              </span>
              <Palette className="w-3.5 h-3.5 text-[#236349] dark:text-[#AAD4AD]" />
            </button>

            <button
              type="button"
              onClick={onOpenStats}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#52605A] dark:text-[#BECABE] hover:bg-[#EDF3E8] dark:hover:bg-[#202B23] transition-colors"
            >
              <Layers className="w-3.5 h-3.5" />
              {ui.backupHistoryBtn}
            </button>
          </div>

          <div className="flex items-center gap-3 text-[11px] text-[#63716A] dark:text-[#A5B4A5]">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-[#95692D] dark:text-[#DBBC7B]" />
              Lichess Open Database (CC0)
            </span>
            <span>·</span>
            <a
              href="https://github.com/mohammed-el-baraka/barkok-chess"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[#236349] dark:text-[#AAD4AD] hover:underline"
            >
              GitHub
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
