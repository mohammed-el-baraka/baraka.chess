import {
  ArrowRight,
  BarChart3,
  Crown,
  Download,
  Flame,
  Layers,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import type { BoardThemeId, PuzzleManifest, UserProgress } from '../types/puzzle';
import { getThemeDescription, getThemeLabel } from '../data/themes';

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
  { id: 'mateIn1', tag: 'Fast Finish' },
  { id: 'mateIn2', tag: 'Checkmate' },
  { id: 'fork', tag: 'Double Attack' },
  { id: 'pin', tag: 'Tactical Bind' },
  { id: 'sacrifice', tag: 'Brilliancy' },
  { id: 'backRankMate', tag: 'King Trap' },
  { id: 'skewer', tag: 'Line Tactic' },
  { id: 'endgame', tag: 'Precision' },
] as const;

const BOARD_SWATCHES: Record<BoardThemeId, { label: string; light: string; dark: string }> = {
  forest: { label: 'Forest', light: '#EDF3E8', dark: '#4B8062' },
  walnut: { label: 'Walnut', light: '#EADBC8', dark: '#A87C56' },
  slate: { label: 'Slate', light: '#DCE3EC', dark: '#6E85A1' },
  amethyst: { label: 'Amethyst', light: '#F3EFFD', dark: '#A78BFA' },
  marble: { label: 'Marble', light: '#F1F2F6', dark: '#8A95A5' },
  obsidian: { label: 'Obsidian', light: '#9CA3AF', dark: '#374151' },
};

function getRankInfo(rating: number): { title: string; nextMilestone: number; progressPct: number } {
  const milestones = [
    { cap: 1000, title: 'Apprentice' },
    { cap: 1200, title: 'Club Challenger' },
    { cap: 1400, title: 'Tactical Striker' },
    { cap: 1600, title: 'Sharp Tactician' },
    { cap: 1800, title: 'Candidate Master' },
    { cap: 2000, title: 'Master Vision' },
    { cap: 2400, title: 'Grandmaster Eye' },
  ];
  for (let i = 0; i < milestones.length; i++) {
    const m = milestones[i];
    if (rating < m.cap) {
      const floor = i === 0 ? 600 : milestones[i - 1].cap;
      const pct = Math.max(4, Math.min(100, Math.round(((rating - floor) / (m.cap - floor)) * 100)));
      return { title: m.title, nextMilestone: m.cap, progressPct: pct };
    }
  }
  return { title: 'Grandmaster Eye', nextMilestone: 2600, progressPct: 100 };
}

function getSolvedTodayCount(progress: UserProgress): number {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const cutoff = startOfDay.getTime();
  return Object.values(progress.solvedIds).filter((rec) => rec.solvedAt >= cutoff).length;
}

function getWeakestTheme(progress: UserProgress): { id: string; accuracy: number; total: number } | null {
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
  const iconSrc = `${import.meta.env.BASE_URL}icon-512.png`;
  const attempts = progress.totalSolved + progress.totalFailed;
  const accuracy = attempts > 0 ? Math.round((progress.totalSolved / attempts) * 100) : null;
  const mistakeCount = progress.mistakeQueue.length;
  const solvedToday = getSolvedTodayCount(progress);
  const dailyGoal = 10;
  const dailyPct = Math.min(100, Math.round((solvedToday / dailyGoal) * 100));
  const rank = getRankInfo(progress.rating);
  const weakest = getWeakestTheme(progress);
  const boardSwatch = BOARD_SWATCHES[progress.settings.boardTheme] ?? BOARD_SWATCHES.forest;
  const totalPuzzles = manifest?.totalPuzzles ?? 120;
  const shardCount = manifest?.shards.length ?? 8;

  return (
    <div className="flex-1 overflow-y-auto slim-scroll">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-9 space-y-6 sm:space-y-8">
        {/* Hero Card */}
        <section className="relative overflow-hidden rounded-3xl border border-[#E2E6DE] dark:border-[#344237] bg-white dark:bg-[#1C261F] shadow-sm">
          {/* Atmospheric emerald radial glow (desktop/tablet only to save GPU fill-rate on low-end mobile) */}
          <div
            aria-hidden="true"
            className="hidden sm:block pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full opacity-35 dark:opacity-25 blur-3xl"
            style={{
              background:
                'radial-gradient(circle, rgba(35,99,73,0.55) 0%, rgba(75,128,98,0.22) 55%, transparent 75%)',
            }}
          />
          <div
            aria-hidden="true"
            className="hidden sm:block pointer-events-none absolute -bottom-24 -left-16 w-72 h-72 rounded-full opacity-20 dark:opacity-20 blur-3xl"
            style={{
              background:
                'radial-gradient(circle, rgba(219,188,123,0.45) 0%, transparent 70%)',
            }}
          />

          <div className="relative p-5 sm:p-8 lg:p-9 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            {/* Brand & Primary CTA */}
            <div className="lg:col-span-7 space-y-5">
              <div className="flex items-center gap-4">
                <img
                  src={iconSrc}
                  alt="baraka.chess emblem"
                  className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 drop-shadow-[0_10px_24px_rgba(35,99,73,0.38)] select-none"
                />
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#FAF3E7] dark:bg-[#26362A] text-[#95692D] dark:text-[#DBBC7B] border border-[#95692D]/20 dark:border-[#DBBC7B]/25">
                    <Crown className="w-3 h-3" />
                    {rank.title}
                  </div>
                  <h1 className="mt-1 text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-[#202B27] dark:text-[#EEF3E9]">
                    baraka<span className="text-[#236349] dark:text-[#AAD4AD]">.chess</span>
                  </h1>
                </div>
              </div>

              <p className="text-sm sm:text-base text-[#52605A] dark:text-[#BECABE] max-w-xl leading-relaxed">
                Train sharper tactical calculation with adaptive Elo puzzles, 25 curated motifs,
                mistake drills, and an instant analysis sandbox — zero ads, zero clutter.
              </p>

              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
                <button
                  type="button"
                  onClick={onPlayRated}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#236349] hover:bg-[#184D38] dark:bg-[#AAD4AD] dark:hover:bg-[#C4E6C2] text-white dark:text-[#151C18] text-sm font-extrabold shadow-md shadow-[#236349]/25 transition-all active:scale-[0.98]"
                >
                  <Swords className="w-4 h-4" />
                  {hasActivePuzzle ? 'Enter Rated Arena' : 'Play Rated Puzzles'}
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onOpenThemes}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#EDF3E8] hover:bg-[#BCE1B9] dark:bg-[#202B23] dark:hover:bg-[#26362A] text-[#202B27] dark:text-[#EEF3E9] border border-[#E2E6DE] dark:border-[#344237] text-sm font-bold transition-colors"
                >
                  <SlidersHorizontal className="w-4 h-4 text-[#236349] dark:text-[#AAD4AD]" />
                  Pick Themes
                </button>

                <a
                  href="https://github.com/mohammed-el-baraka/baraka.chess/releases/latest"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-full text-xs font-bold text-[#52605A] dark:text-[#BECABE] hover:text-[#236349] dark:hover:text-[#AAD4AD] hover:bg-[#EDF3E8]/70 dark:hover:bg-[#202B23] transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Android APK
                </a>
              </div>
            </div>

            {/* Live Player Profile & Daily Goal Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-[#E2E6DE] dark:border-[#344237] bg-[#FAFAF7] dark:bg-[#151C18]/90 p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#63716A] dark:text-[#A5B4A5]">
                      Tactical Rating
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
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold bg-[#EDF3E8] dark:bg-[#26362A] text-[#236349] dark:text-[#AAD4AD] hover:opacity-90 transition-opacity"
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    Stats
                  </button>
                </div>

                {/* Next Rank Progress */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="text-[#52605A] dark:text-[#BECABE]">
                      Next milestone: {rank.nextMilestone}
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

                {/* 3 Compact Metrics */}
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div className="rounded-xl border border-[#E2E6DE] dark:border-[#344237] bg-white dark:bg-[#1C261F] p-2.5 text-center">
                    <div className="flex items-center justify-center gap-1 text-[#95692D] dark:text-[#DBBC7B]">
                      <Flame className="w-3.5 h-3.5 fill-current" />
                      <span className="text-base font-black tabular-nums">{progress.streak}</span>
                    </div>
                    <p className="text-[10px] font-semibold text-[#63716A] dark:text-[#A5B4A5] mt-0.5">
                      Streak (Best {progress.bestStreak})
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E2E6DE] dark:border-[#344237] bg-white dark:bg-[#1C261F] p-2.5 text-center">
                    <p className="text-base font-black tabular-nums text-[#202B27] dark:text-[#EEF3E9]">
                      {accuracy !== null ? `${accuracy}%` : '—'}
                    </p>
                    <p className="text-[10px] font-semibold text-[#63716A] dark:text-[#A5B4A5] mt-0.5">
                      Accuracy ({progress.totalSolved})
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E2E6DE] dark:border-[#344237] bg-white dark:bg-[#1C261F] p-2.5 text-center">
                    <p className="text-base font-black tabular-nums text-[#236349] dark:text-[#AAD4AD]">
                      {solvedToday}/{dailyGoal}
                    </p>
                    <p className="text-[10px] font-semibold text-[#63716A] dark:text-[#A5B4A5] mt-0.5">
                      Today ({dailyPct}%)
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
              Choose Training Mode
            </h2>
            <span className="text-xs font-medium text-[#63716A] dark:text-[#A5B4A5] tabular-nums">
              {totalPuzzles.toLocaleString()} verified puzzles · {shardCount} rating shards
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Mode 1: Rated Adaptive */}
            <button
              type="button"
              onClick={onPlayRated}
              className="group text-left rounded-2xl border border-[#E2E6DE] dark:border-[#344237] hover:border-[#236349] dark:hover:border-[#AAD4AD] bg-white dark:bg-[#1C261F] p-5 transition-all hover:shadow-md flex flex-col justify-between gap-4"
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
                  <h3 className="text-base font-extrabold text-[#202B27] dark:text-[#EEF3E9] group-hover:text-[#236349] dark:group-hover:text-[#AAD4AD] transition-colors">
                    Rated Adaptive
                  </h3>
                  <p className="mt-1 text-xs text-[#52605A] dark:text-[#BECABE] leading-relaxed">
                    Dynamic difficulty matched to your live tactical rating with streak tracking and
                    instant Elo feedback.
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs font-bold text-[#236349] dark:text-[#AAD4AD]">
                <span>Start Rated Run</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </div>
            </button>

            {/* Mode 2: Themes & Rating Lab */}
            <button
              type="button"
              onClick={onOpenThemes}
              className="group text-left rounded-2xl border border-[#E2E6DE] dark:border-[#344237] hover:border-[#236349] dark:hover:border-[#AAD4AD] bg-white dark:bg-[#1C261F] p-5 transition-all hover:shadow-md flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="w-10 h-10 rounded-xl bg-[#EDF3E8] dark:bg-[#26362A] text-[#4B8062] dark:text-[#BCE1B9] flex items-center justify-center">
                    <Target className="w-5 h-5" />
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EDF3E8] dark:bg-[#202B23] text-[#52605A] dark:text-[#BECABE]">
                    25 Motifs
                  </span>
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#202B27] dark:text-[#EEF3E9] group-hover:text-[#236349] dark:group-hover:text-[#AAD4AD] transition-colors">
                    Themes &amp; Rating Lab
                  </h3>
                  <p className="mt-1 text-xs text-[#52605A] dark:text-[#BECABE] leading-relaxed">
                    Isolate forks, pins, sacrifices, smothered mates, or custom Elo bands to build
                    pattern recognition fast.
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs font-bold text-[#236349] dark:text-[#AAD4AD]">
                <span>Open Filter Lab</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </div>
            </button>

            {/* Mode 3: Mistakes & Weaknesses */}
            <button
              type="button"
              onClick={onPlayMistakes}
              className="group text-left rounded-2xl border border-[#E2E6DE] dark:border-[#344237] hover:border-[#95692D] dark:hover:border-[#DBBC7B] bg-white dark:bg-[#1C261F] p-5 transition-all hover:shadow-md flex flex-col justify-between gap-4"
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
                    {mistakeCount > 0 ? `${mistakeCount} to review` : 'All clear'}
                  </span>
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#202B27] dark:text-[#EEF3E9] group-hover:text-[#95692D] dark:group-hover:text-[#DBBC7B] transition-colors">
                    Mistake Review
                  </h3>
                  <p className="mt-1 text-xs text-[#52605A] dark:text-[#BECABE] leading-relaxed">
                    {weakest
                      ? `Your sharpest gain right now: ${getThemeLabel(weakest.id)} (${weakest.accuracy}% accuracy).`
                      : 'Every missed puzzle lands here automatically so you can retry until it becomes instinct.'}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs font-bold text-[#95692D] dark:text-[#DBBC7B]">
                <span>{mistakeCount > 0 ? 'Drill Missed Puzzles' : 'View Review Queue'}</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </div>
            </button>
          </div>
        </section>

        {/* Quick-Launch Tactical Motifs */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#63716A] dark:text-[#A5B4A5] flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-[#95692D] dark:text-[#DBBC7B]" />
              Quick-Launch Drills
            </h2>
            <button
              type="button"
              onClick={onOpenThemes}
              className="text-xs font-bold text-[#236349] dark:text-[#AAD4AD] hover:underline"
            >
              All 25 themes →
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
                  title={getThemeDescription(drill.id)}
                  className="group text-left rounded-2xl border border-[#E2E6DE] dark:border-[#344237] hover:border-[#236349] dark:hover:border-[#AAD4AD] bg-white dark:bg-[#1C261F] hover:bg-[#EDF3E8]/55 dark:hover:bg-[#202B23] px-4 py-3.5 transition-all"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#4B8062] dark:text-[#AAD4AD]">
                      {drill.tag}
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
                  <p className="mt-1 text-sm font-bold text-[#202B27] dark:text-[#EEF3E9] group-hover:text-[#236349] dark:group-hover:text-[#AAD4AD] transition-colors truncate">
                    {getThemeLabel(drill.id)}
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
                {boardSwatch.label} Board
              </span>
              <Settings className="w-3.5 h-3.5 text-[#63716A] dark:text-[#A5B4A5]" />
            </button>

            <button
              type="button"
              onClick={onOpenStats}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#52605A] dark:text-[#BECABE] hover:bg-[#EDF3E8] dark:hover:bg-[#202B23] transition-colors"
            >
              <Layers className="w-3.5 h-3.5" />
              Backup &amp; History
            </button>
          </div>

          <div className="flex items-center gap-3 text-[11px] text-[#63716A] dark:text-[#A5B4A5]">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-[#95692D] dark:text-[#DBBC7B]" />
              Lichess Open Database (CC0)
            </span>
            <span>·</span>
            <a
              href="https://github.com/mohammed-el-baraka/baraka.chess"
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
