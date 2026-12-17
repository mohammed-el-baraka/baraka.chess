import { useEffect, useMemo, useState } from 'react';
import { Check, SlidersHorizontal, X } from 'lucide-react';
import type { FilterOptions, PuzzleManifest } from '../types/puzzle';
import { THEME_CATALOG, getThemeLabel, type ThemeCategory } from '../data/themes';

interface FilterDrawerProps {
  open: boolean;
  manifest: PuzzleManifest | null;
  filter: FilterOptions;
  onClose: () => void;
  onApply: (next: FilterOptions) => void;
}

const QUICK_PRESETS: Array<{ label: string; themes: string[]; min: number; max: number }> = [
  { label: 'All Tactics', themes: [], min: 600, max: 2500 },
  { label: 'Mate in 1–2', themes: ['mateIn1', 'mateIn2'], min: 600, max: 1800 },
  { label: 'Forks & Skewers', themes: ['fork', 'skewer'], min: 800, max: 2000 },
  { label: 'Pins & Discovered', themes: ['pin', 'discoveredAttack', 'doubleCheck'], min: 1000, max: 2200 },
  { label: 'Sacrifices & Back Rank', themes: ['sacrifice', 'backRankMate', 'deflection'], min: 1100, max: 2400 },
  { label: 'Endgame & Promotion', themes: ['endgame', 'promotion'], min: 800, max: 2500 },
];

const CATEGORIES: ThemeCategory[] = [
  'Checkmates',
  'Tactical Motifs',
  'Advanced Tactics',
  'Game Phase',
];

export function FilterDrawer({ open, manifest, filter, onClose, onApply }: FilterDrawerProps) {
  const [draft, setDraft] = useState<FilterOptions>(filter);

  useEffect(() => {
    if (open) setDraft(filter);
  }, [open, filter]);

  const minBound = manifest ? Math.max(400, Math.floor(manifest.ratingMin / 50) * 50) : 600;
  const maxBound = manifest ? Math.min(3200, Math.ceil(manifest.ratingMax / 50) * 50) : 2500;

  const estimatedMatches = useMemo(() => {
    if (!manifest) return null;
    const overlappingShards = manifest.shards.filter(
      (s) => s.maxRating >= draft.minRating && s.minRating <= draft.maxRating,
    );
    if (draft.themes.length === 0) {
      return overlappingShards.reduce((sum, s) => sum + s.count, 0);
    }
    // Upper-bound estimate across shards containing any selected theme
    let est = 0;
    for (const s of overlappingShards) {
      const sumThemes = draft.themes.reduce((acc, t) => acc + (s.themes[t] || 0), 0);
      est += Math.min(s.count, sumThemes);
    }
    return est;
  }, [draft.maxRating, draft.minRating, draft.themes, manifest]);

  const availableThemeIds = useMemo(() => {
    if (!manifest) return new Set<string>(THEME_CATALOG.map((t) => t.id));
    return new Set(Object.keys(manifest.themes));
  }, [manifest]);

  if (!open) return null;

  const toggleTheme = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      themes: prev.themes.includes(id)
        ? prev.themes.filter((t) => t !== id)
        : [...prev.themes, id],
    }));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Filter puzzles by tactical theme and rating"
    >
      <div
        className="w-full max-w-md h-full bg-white dark:bg-[#14171f] border-l border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-emerald-500" />
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              Theme & Rating Filter
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filter drawer"
            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto slim-scroll p-5 space-y-6">
          {/* Quick Presets */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">
              Quick Presets
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      themes: preset.themes,
                      minRating: Math.max(minBound, preset.min),
                      maxRating: Math.min(maxBound, preset.max),
                    }))
                  }
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-zinc-100 dark:bg-zinc-800 hover:bg-emerald-500/15 hover:text-emerald-600 dark:hover:text-emerald-400 text-zinc-700 dark:text-zinc-300 transition-colors"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Rating Range */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Target Rating Range
              </span>
              <span className="text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                {draft.minRating} – {draft.maxRating}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  Min Rating ({draft.minRating})
                </span>
                <input
                  type="range"
                  min={minBound}
                  max={maxBound}
                  step={50}
                  value={draft.minRating}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setDraft((prev) => ({
                      ...prev,
                      minRating: Math.min(val, prev.maxRating - 50),
                    }));
                  }}
                  className="w-full mt-1 accent-emerald-500"
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  Max Rating ({draft.maxRating})
                </span>
                <input
                  type="range"
                  min={minBound}
                  max={maxBound}
                  step={50}
                  value={draft.maxRating}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setDraft((prev) => ({
                      ...prev,
                      maxRating: Math.max(val, prev.minRating + 50),
                    }));
                  }}
                  className="w-full mt-1 accent-emerald-500"
                />
              </label>
            </div>

            <label className="flex items-center justify-between pt-2 border-t border-zinc-200/80 dark:border-zinc-800 cursor-pointer">
              <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Unseen puzzles only
              </span>
              <input
                type="checkbox"
                checked={draft.unseenOnly}
                onChange={(e) => setDraft((prev) => ({ ...prev, unseenOnly: e.target.checked }))}
                className="w-4 h-4 rounded accent-emerald-500"
              />
            </label>
          </div>

          {/* Grouped Theme Chips */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Tactical Themes{' '}
                {draft.themes.length > 0 && `(${draft.themes.length} selected)`}
              </p>
              {draft.themes.length > 0 && (
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, themes: [] }))}
                  className="text-xs font-semibold text-rose-500 hover:text-rose-600"
                >
                  Clear all
                </button>
              )}
            </div>

            {CATEGORIES.map((category) => {
              const items = THEME_CATALOG.filter(
                (t) => t.category === category && availableThemeIds.has(t.id),
              );
              if (items.length === 0) return null;
              return (
                <div key={category}>
                  <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-2">
                    {category}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {items.map((item) => {
                      const active = draft.themes.includes(item.id);
                      const count = manifest?.themes[item.id];
                      return (
                        <button
                          key={item.id}
                          type="button"
                          title={item.shortDesc}
                          onClick={() => toggleTheme(item.id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                            active
                              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-zinc-700'
                          }`}
                        >
                          {active && <Check className="w-3 h-3" />}
                          <span>{getThemeLabel(item.id)}</span>
                          {count !== undefined && (
                            <span className="text-[10px] tabular-nums opacity-65">{count}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#111319] flex items-center justify-between gap-3">
          <div className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
            {estimatedMatches !== null ? (
              <>
                ~<strong className="text-zinc-900 dark:text-zinc-100">{estimatedMatches}</strong> in matching shards
              </>
            ) : (
              'Dynamic shard loading'
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              onApply(draft);
              onClose();
            }}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-bold shadow-sm shadow-emerald-500/25 transition-colors"
          >
            Start Practicing
          </button>
        </div>
      </div>
    </div>
  );
}
