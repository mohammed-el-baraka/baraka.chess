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
      className="fixed inset-0 z-50 flex justify-end bg-[#0F0D1A]/60 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Filter puzzles by tactical theme and rating"
    >
      <div
        className="w-full max-w-md h-full bg-white dark:bg-[#1A162B] border-l border-[#7C3AED]/15 dark:border-[#A78BFA]/20 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#7C3AED]/12 dark:border-[#A78BFA]/15 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#7C3AED] dark:text-[#A78BFA]" />
            <h2 className="text-base font-bold text-[#1E1B2E] dark:text-[#F5F3FF]">
              Theme & Rating Filter
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filter drawer"
            className="p-1.5 rounded-full text-[#5B5478] dark:text-[#A9A2C6] hover:text-[#1E1B2E] dark:hover:text-[#F5F3FF] hover:bg-[#EDE9FE] dark:hover:bg-[#241E3A]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto slim-scroll p-5 space-y-6">
          {/* Quick Presets */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5B5478] dark:text-[#A9A2C6] mb-2">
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
                  className="px-3 py-1 rounded-full text-xs font-semibold bg-[#F3EFFD] dark:bg-[#241E3A] hover:bg-[#EDE9FE] dark:hover:bg-[#3B2D6E] text-[#7C3AED] dark:text-[#A78BFA] transition-colors"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Rating Range */}
          <div className="rounded-2xl border border-[#7C3AED]/15 dark:border-[#A78BFA]/18 bg-[#FAF8FF] dark:bg-[#241E3A]/80 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#5B5478] dark:text-[#A9A2C6]">
                Target Rating Range
              </span>
              <span className="text-sm font-bold tabular-nums text-[#7C3AED] dark:text-[#A78BFA]">
                {draft.minRating} – {draft.maxRating}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-[11px] font-medium text-[#5B5478] dark:text-[#A9A2C6]">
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
                  className="w-full mt-1 accent-[#7C3AED] dark:accent-[#A78BFA]"
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-medium text-[#5B5478] dark:text-[#A9A2C6]">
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
                  className="w-full mt-1 accent-[#7C3AED] dark:accent-[#A78BFA]"
                />
              </label>
            </div>

            <label className="flex items-center justify-between pt-2 border-t border-[#7C3AED]/12 dark:border-[#A78BFA]/15 cursor-pointer">
              <span className="text-xs font-medium text-[#1E1B2E] dark:text-[#F5F3FF]">
                Unseen puzzles only
              </span>
              <input
                type="checkbox"
                checked={draft.unseenOnly}
                onChange={(e) => setDraft((prev) => ({ ...prev, unseenOnly: e.target.checked }))}
                className="w-4 h-4 rounded accent-[#7C3AED] dark:accent-[#A78BFA]"
              />
            </label>
          </div>

          {/* Grouped Theme Chips */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5B5478] dark:text-[#A9A2C6]">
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
                  <p className="text-xs font-semibold text-[#1E1B2E] dark:text-[#F5F3FF] mb-2">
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
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                            active
                              ? 'border-[#7C3AED] dark:border-[#A78BFA] bg-[#EDE9FE] dark:bg-[#3B2D6E] text-[#7C3AED] dark:text-[#F5F3FF]'
                              : 'border-[#7C3AED]/15 dark:border-[#A78BFA]/18 bg-white dark:bg-[#241E3A]/60 text-[#1E1B2E] dark:text-[#F5F3FF] hover:border-[#7C3AED]/40 dark:hover:border-[#A78BFA]/40'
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
        <div className="p-4 border-t border-[#7C3AED]/12 dark:border-[#A78BFA]/15 bg-[#FAF8FF] dark:bg-[#0F0D1A] flex items-center justify-between gap-3">
          <div className="text-xs text-[#5B5478] dark:text-[#A9A2C6] tabular-nums">
            {estimatedMatches !== null ? (
              <>
                ~<strong className="text-[#1E1B2E] dark:text-[#F5F3FF]">{estimatedMatches}</strong> in matching shards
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
            className="px-5 py-2.5 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] dark:bg-[#A78BFA] dark:hover:bg-[#C4B5FD] text-white dark:text-[#0F0D1A] text-sm font-bold shadow-sm transition-colors"
          >
            Start Practicing
          </button>
        </div>
      </div>
    </div>
  );
}
