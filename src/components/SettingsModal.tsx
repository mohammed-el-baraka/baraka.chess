import { useEffect, useState } from 'react';
import { Database, Palette, Settings, X } from 'lucide-react';
import type {
  BoardThemeId,
  PieceThemeId,
  PuzzleManifest,
  UserSettings,
} from '../types/puzzle';
import { puzzleRepo } from '../lib/puzzleLoader';

interface SettingsModalProps {
  open: boolean;
  settings: UserSettings;
  manifest: PuzzleManifest | null;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
}

const BOARD_THEMES: Array<{ id: BoardThemeId; label: string; light: string; dark: string }> = [
  { id: 'walnut', label: 'Walnut', light: '#ebd7b7', dark: '#b58863' },
  { id: 'slate', label: 'Slate', light: '#dce4ec', dark: '#6c88a6' },
  { id: 'emerald', label: 'Emerald', light: '#eeeed2', dark: '#769656' },
  { id: 'marble', label: 'Marble', light: '#ece9e4', dark: '#9b968e' },
  { id: 'obsidian', label: 'Obsidian', light: '#8c96a6', dark: '#434c5c' },
];

const PIECE_THEMES: Array<{ id: PieceThemeId; label: string; desc: string }> = [
  { id: 'cburnett', label: 'Classic Staunton', desc: 'Crisp Lichess vector set' },
  { id: 'contrast', label: 'High Contrast', desc: 'Sharper edges & deeper shadow' },
  { id: 'warm', label: 'Tournament Ivory', desc: 'Warm antique piece tone' },
];

export function SettingsModal({
  open,
  settings,
  manifest,
  onClose,
  onUpdateSettings,
}: SettingsModalProps) {
  const [customUrlDraft, setCustomUrlDraft] = useState(settings.customPuzzleBaseUrl);

  useEffect(() => {
    if (open) setCustomUrlDraft(settings.customPuzzleBaseUrl);
  }, [open, settings.customPuzzleBaseUrl]);

  if (!open) return null;

  const loadedShards = puzzleRepo.getLoadedShardIds();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-3 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Board themes, preferences, and dataset settings"
    >
      <div
        className="w-full max-w-lg max-h-[88dvh] rounded-2xl bg-white dark:bg-[#14171f] border border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-emerald-500" />
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              Board & Dataset Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings modal"
            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto slim-scroll p-5 space-y-6">
          {/* Board Palette */}
          <div>
            <div className="flex items-center gap-1.5 mb-2.5">
              <Palette className="w-3.5 h-3.5 text-emerald-500" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Board Theme
              </h3>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {BOARD_THEMES.map((bt) => {
                const active = settings.boardTheme === bt.id;
                return (
                  <button
                    key={bt.id}
                    type="button"
                    onClick={() => onUpdateSettings({ boardTheme: bt.id })}
                    className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border transition-all ${
                      active
                        ? 'border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/40'
                        : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-md overflow-hidden grid grid-cols-2 grid-rows-2 border border-black/15">
                      <span style={{ backgroundColor: bt.light }} />
                      <span style={{ backgroundColor: bt.dark }} />
                      <span style={{ backgroundColor: bt.dark }} />
                      <span style={{ backgroundColor: bt.light }} />
                    </div>
                    <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                      {bt.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Piece Styling */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">
              Piece Theme
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {PIECE_THEMES.map((pt) => {
                const active = settings.pieceTheme === pt.id;
                return (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => onUpdateSettings({ pieceTheme: pt.id })}
                    className={`text-left p-2.5 rounded-xl border transition-all ${
                      active
                        ? 'border-emerald-500 bg-emerald-500/10'
                        : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'
                    }`}
                  >
                    <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">{pt.label}</p>
                    <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5">{pt.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Gameplay Toggles */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Gameplay Preferences
            </h3>

            {[
              {
                key: 'soundEnabled' as const,
                label: 'Sound effects',
                desc: 'Subtle synthesized move, capture, check, and solve tones',
              },
              {
                key: 'autoAdvance' as const,
                label: 'Auto-advance on solve',
                desc: 'Automatically load the next puzzle shortly after solving',
              },
              {
                key: 'showObjectiveHint' as const,
                label: 'Show puzzle objective',
                desc: 'Display cues like "Checkmate in 2" vs "Find the best move"',
              },
              {
                key: 'showCoordinates' as const,
                label: 'Show board coordinates',
                desc: 'Render file (a–h) and rank (1–8) labels on the board',
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 px-3.5 py-2.5 cursor-pointer"
              >
                <div>
                  <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    {item.label}
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings[item.key]}
                  onChange={(e) => onUpdateSettings({ [item.key]: e.target.checked })}
                  className="w-4 h-4 accent-emerald-500 shrink-0"
                />
              </label>
            ))}
          </div>

          {/* Sharded Puzzle Dataset & CDN Override */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-4 space-y-3">
            <div className="flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-emerald-500" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Sharded Puzzle Dataset
              </h3>
            </div>

            {manifest && (
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 p-2.5">
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400 block">
                    Indexed Puzzles
                  </span>
                  <span className="font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
                    {manifest.totalPuzzles.toLocaleString()} ({manifest.shards.length} shards)
                  </span>
                </div>
                <div className="rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 p-2.5">
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400 block">
                    Loaded On Demand
                  </span>
                  <span className="font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {loadedShards.length} / {manifest.shards.length} shards
                  </span>
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                External Shard Base URL (Optional CDN / GitHub Release)
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={customUrlDraft}
                  onChange={(e) => setCustomUrlDraft(e.target.value)}
                  placeholder="Default: ./puzzles (bundled shards)"
                  className="flex-1 px-3 py-1.5 rounded-lg text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ customPuzzleBaseUrl: customUrlDraft.trim() })}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-600 text-white transition-colors"
                >
                  Apply
                </button>
              </div>
              <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-1">
                Point to any CORS-enabled directory containing <code>manifest.json</code> and band shard JSON chunks. Leave empty to use local shards.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
