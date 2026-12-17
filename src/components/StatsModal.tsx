import { useRef, useState } from 'react';
import {
  BarChart3,
  Download,
  Flame,
  RotateCcw,
  Target,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import type { UserProgress } from '../types/puzzle';
import { exportProgressJson, validateImportedProgress } from '../lib/storage';
import { getThemeLabel } from '../data/themes';

interface StatsModalProps {
  open: boolean;
  progress: UserProgress;
  onClose: () => void;
  onImportProgress: (imported: UserProgress) => void;
  onResetProgress: () => void;
  onPracticeTheme: (themeId: string) => void;
}

function RatingSparkline({
  history,
  currentRating,
}: {
  history: UserProgress['ratingHistory'];
  currentRating: number;
}) {
  const points = history.length > 0 ? history.map((h) => h.rating) : [currentRating];
  const minVal = Math.min(...points) - 25;
  const maxVal = Math.max(...points) + 25;
  const range = Math.max(50, maxVal - minVal);

  const width = 420;
  const height = 96;
  const padX = 8;
  const padY = 10;

  const coords = points.map((val, idx) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y = padY + (1 - (val - minVal) / range) * (height - padY * 2);
    return { x, y, val };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${height} L ${coords[0].x.toFixed(1)} ${height} Z`
      : '';

  return (
    <div className="rounded-2xl border border-[#7C3AED]/14 dark:border-[#A78BFA]/18 bg-[#FAF8FF] dark:bg-[#241E3A] p-3.5">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-semibold text-[#5B5478] dark:text-[#A9A2C6]">
          Rated Progression ({history.length} rated puzzles)
        </span>
        <span className="text-xs font-mono font-bold tabular-nums text-[#7C3AED] dark:text-[#A78BFA]">
          {Math.min(...points)} – {Math.max(...points)}
        </span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-24 overflow-visible"
        aria-label="Rating progression chart"
      >
        {areaPath && (
          <path d={areaPath} fill="currentColor" className="text-[#7C3AED]/14 dark:text-[#A78BFA]/16" />
        )}
        {coords.length > 1 ? (
          <path
            d={linePath}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-[#7C3AED] dark:text-[#A78BFA]"
          />
        ) : (
          <line
            x1={padX}
            y1={height / 2}
            x2={width - padX}
            y2={height / 2}
            stroke="currentColor"
            strokeWidth="2"
            strokeDasharray="4 4"
            className="text-[#A78BFA]/45"
          />
        )}
        {coords.length > 0 && (
          <circle
            cx={coords[coords.length - 1].x}
            cy={coords[coords.length - 1].y}
            r="4"
            className="fill-[#7C3AED] dark:fill-[#A78BFA]"
          />
        )}
      </svg>
    </div>
  );
}

export function StatsModal({
  open,
  progress,
  onClose,
  onImportProgress,
  onResetProgress,
  onPracticeTheme,
}: StatsModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ tone: 'ok' | 'err'; text: string } | null>(
    null,
  );
  const [confirmReset, setConfirmReset] = useState(false);

  if (!open) return null;

  const totalAttempts = progress.totalSolved + progress.totalFailed;
  const accuracy = totalAttempts > 0 ? Math.round((progress.totalSolved / totalAttempts) * 100) : 0;

  const themeRows = Object.entries(progress.themeStats)
    .map(([theme, stat]) => {
      const total = stat.solved + stat.failed;
      const pct = total > 0 ? Math.round((stat.solved / total) * 100) : 0;
      return { theme, solved: stat.solved, failed: stat.failed, total, pct };
    })
    .filter((r) => r.total > 0)
    .sort((a, b) => b.total - a.total);

  const handleExport = () => {
    const json = exportProgressJson(progress);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `baraka-chess-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage({ tone: 'ok', text: 'Exported baraka.chess progress backup as JSON.' });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const res = validateImportedProgress(parsed);
        if (!res.ok) {
          setStatusMessage({ tone: 'err', text: res.error });
        } else {
          onImportProgress(res.data);
          setStatusMessage({
            tone: 'ok',
            text: `Imported progress cleanly (Rating ${res.data.rating}, ${res.data.totalSolved} solved).`,
          });
        }
      } catch {
        setStatusMessage({ tone: 'err', text: 'Could not parse file as valid JSON.' });
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F0D1A]/65 backdrop-blur-[2px] p-3 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Training statistics and progress backup"
    >
      <div
        className="w-full max-w-xl max-h-[88dvh] rounded-3xl bg-white dark:bg-[#1A162B] border border-[#7C3AED]/15 dark:border-[#A78BFA]/20 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#7C3AED]/12 dark:border-[#A78BFA]/15 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#7C3AED] dark:text-[#A78BFA]" />
            <h2 className="text-base font-bold text-[#1E1B2E] dark:text-[#F5F3FF]">
              Progress & Accuracy Stats
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close statistics modal"
            className="p-1.5 rounded-full text-[#5B5478] dark:text-[#A9A2C6] hover:text-[#1E1B2E] dark:hover:text-[#F5F3FF] hover:bg-[#EDE9FE] dark:hover:bg-[#241E3A]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto slim-scroll p-5 space-y-5">
          {/* KPI Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-2xl border border-[#7C3AED]/14 dark:border-[#A78BFA]/16 bg-[#FAF8FF] dark:bg-[#241E3A] p-3">
              <div className="flex items-center gap-1 text-[11px] font-semibold text-[#5B5478] dark:text-[#A9A2C6]">
                <Trophy className="w-3.5 h-3.5 text-[#7C3AED] dark:text-[#A78BFA]" />
                Rating
              </div>
              <p className="text-xl font-bold tabular-nums text-[#1E1B2E] dark:text-[#F5F3FF] mt-1">
                {progress.rating}
              </p>
            </div>

            <div className="rounded-2xl border border-[#7C3AED]/14 dark:border-[#A78BFA]/16 bg-[#FAF8FF] dark:bg-[#241E3A] p-3">
              <div className="flex items-center gap-1 text-[11px] font-semibold text-[#5B5478] dark:text-[#A9A2C6]">
                <Target className="w-3.5 h-3.5 text-emerald-500" />
                Accuracy
              </div>
              <p className="text-xl font-bold tabular-nums text-[#1E1B2E] dark:text-[#F5F3FF] mt-1">
                {accuracy}%
              </p>
            </div>

            <div className="rounded-2xl border border-[#7C3AED]/14 dark:border-[#A78BFA]/16 bg-[#FAF8FF] dark:bg-[#241E3A] p-3">
              <div className="flex items-center gap-1 text-[11px] font-semibold text-[#5B5478] dark:text-[#A9A2C6]">
                <Flame className="w-3.5 h-3.5 text-amber-500" />
                Best Streak
              </div>
              <p className="text-xl font-bold tabular-nums text-[#1E1B2E] dark:text-[#F5F3FF] mt-1">
                {progress.bestStreak}
              </p>
            </div>

            <div className="rounded-2xl border border-[#7C3AED]/14 dark:border-[#A78BFA]/16 bg-[#FAF8FF] dark:bg-[#241E3A] p-3">
              <div className="flex items-center gap-1 text-[11px] font-semibold text-[#5B5478] dark:text-[#A9A2C6]">
                <RotateCcw className="w-3.5 h-3.5 text-rose-500" />
                Solved
              </div>
              <p className="text-xl font-bold tabular-nums text-[#1E1B2E] dark:text-[#F5F3FF] mt-1">
                {progress.totalSolved}
              </p>
            </div>
          </div>

          <RatingSparkline history={progress.ratingHistory} currentRating={progress.rating} />

          {/* Theme Accuracy Table */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5B5478] dark:text-[#A9A2C6] mb-2">
              Theme Accuracy Breakdown
            </h3>
            {themeRows.length === 0 ? (
              <p className="text-xs text-[#5B5478] dark:text-[#A9A2C6] rounded-2xl border border-dashed border-[#7C3AED]/20 dark:border-[#A78BFA]/25 p-4">
                No tactical theme data recorded yet. Solve a few puzzles to track accuracy by motif!
              </p>
            ) : (
              <div className="space-y-2 max-h-52 overflow-y-auto slim-scroll pr-1">
                {themeRows.map((row) => (
                  <div
                    key={row.theme}
                    className="flex items-center gap-3 text-xs rounded-xl border border-[#7C3AED]/12 dark:border-[#A78BFA]/14 bg-[#FAF8FF] dark:bg-[#241E3A]/60 px-3 py-2"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onPracticeTheme(row.theme);
                        onClose();
                      }}
                      className="w-32 shrink-0 text-left font-semibold text-[#1E1B2E] dark:text-[#F5F3FF] hover:text-[#7C3AED] dark:hover:text-[#A78BFA] truncate"
                      title={`Practice ${getThemeLabel(row.theme)}`}
                    >
                      {getThemeLabel(row.theme)}
                    </button>
                    <div className="flex-1 h-2 rounded-full bg-[#EDE9FE] dark:bg-[#0F0D1A] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          row.pct >= 75
                            ? 'bg-emerald-500'
                            : row.pct >= 50
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                        }`}
                        style={{ width: `${Math.max(4, row.pct)}%` }}
                      />
                    </div>
                    <span className="w-16 text-right font-mono tabular-nums text-[#5B5478] dark:text-[#A9A2C6]">
                      {row.pct}% ({row.solved}/{row.total})
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Local Backup Export / Import */}
          <div className="rounded-2xl border border-[#7C3AED]/14 dark:border-[#A78BFA]/18 bg-[#FAF8FF] dark:bg-[#241E3A] p-4 space-y-3">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5B5478] dark:text-[#A9A2C6]">
                Local Progress Backup (JSON)
              </h3>
              <p className="text-xs text-[#5B5478] dark:text-[#A9A2C6] mt-0.5">
                All progress stays locally in your browser. Export JSON to transfer between baraka.chess web and mobile.
              </p>
            </div>

            {statusMessage && (
              <p
                className={`text-xs font-semibold px-3 py-2 rounded-xl ${
                  statusMessage.tone === 'ok'
                    ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
                }`}
              >
                {statusMessage.text}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-[#7C3AED] dark:bg-[#A78BFA] text-white dark:text-[#0F0D1A] hover:opacity-90 transition-opacity"
              >
                <Download className="w-3.5 h-3.5" />
                Export JSON
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border border-[#7C3AED]/25 dark:border-[#A78BFA]/30 bg-white dark:bg-[#1A162B] text-[#1E1B2E] dark:text-[#F5F3FF] hover:bg-[#EDE9FE] dark:hover:bg-[#3B2D6E] transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                Import JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />

              <div className="ml-auto">
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="px-3 py-2 rounded-full text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors"
                  >
                    Reset Progress
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onResetProgress();
                        setConfirmReset(false);
                        setStatusMessage({ tone: 'ok', text: 'Progress reset to rating 1200.' });
                      }}
                      className="px-3 py-1.5 rounded-full text-xs font-bold bg-rose-500 text-white hover:bg-rose-600"
                    >
                      Confirm Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-2.5 py-1.5 rounded-full text-xs font-semibold text-[#5B5478] dark:text-[#A9A2C6]"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
