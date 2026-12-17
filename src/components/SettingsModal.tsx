import { useEffect, useState } from 'react';
import { Database, ExternalLink, Info, Palette, Settings, X } from 'lucide-react';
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
  { id: 'amethyst', label: 'Amethyst', light: '#F3EFFD', dark: '#A78BFA' },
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F0D1A]/65 backdrop-blur-[2px] p-3 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Board themes, preferences, and dataset settings"
    >
      <div
        className="w-full max-w-lg max-h-[88dvh] rounded-3xl bg-white dark:bg-[#1A162B] border border-[#7C3AED]/15 dark:border-[#A78BFA]/20 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#7C3AED]/12 dark:border-[#A78BFA]/15 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-[#7C3AED] dark:text-[#A78BFA]" />
            <h2 className="text-base font-bold text-[#1E1B2E] dark:text-[#F5F3FF]">
              Board & Dataset Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings modal"
            className="p-1.5 rounded-full text-[#5B5478] dark:text-[#A9A2C6] hover:text-[#1E1B2E] dark:hover:text-[#F5F3FF] hover:bg-[#EDE9FE] dark:hover:bg-[#241E3A]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto slim-scroll p-5 space-y-6">
          {/* Board Palette */}
          <div>
            <div className="flex items-center gap-1.5 mb-2.5">
              <Palette className="w-3.5 h-3.5 text-[#7C3AED] dark:text-[#A78BFA]" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5B5478] dark:text-[#A9A2C6]">
                Board Theme
              </h3>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {BOARD_THEMES.map((bt) => {
                const active = settings.boardTheme === bt.id;
                return (
                  <button
                    key={bt.id}
                    type="button"
                    onClick={() => onUpdateSettings({ boardTheme: bt.id })}
                    className={`flex flex-col items-center gap-1.5 p-2 rounded-2xl border transition-all ${
                      active
                        ? 'border-[#7C3AED] dark:border-[#A78BFA] bg-[#EDE9FE] dark:bg-[#3B2D6E] ring-1 ring-[#A78BFA]/50'
                        : 'border-[#7C3AED]/14 dark:border-[#A78BFA]/16 hover:border-[#7C3AED]/40 dark:hover:border-[#A78BFA]/40'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-lg overflow-hidden grid grid-cols-2 grid-rows-2 border border-black/15">
                      <span style={{ backgroundColor: bt.light }} />
                      <span style={{ backgroundColor: bt.dark }} />
                      <span style={{ backgroundColor: bt.dark }} />
                      <span style={{ backgroundColor: bt.light }} />
                    </div>
                    <span className="text-[11px] font-semibold text-[#1E1B2E] dark:text-[#F5F3FF]">
                      {bt.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Piece Styling */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5B5478] dark:text-[#A9A2C6] mb-2">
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
                    className={`text-left p-2.5 rounded-2xl border transition-all ${
                      active
                        ? 'border-[#7C3AED] dark:border-[#A78BFA] bg-[#EDE9FE] dark:bg-[#3B2D6E]'
                        : 'border-[#7C3AED]/14 dark:border-[#A78BFA]/16 hover:border-[#7C3AED]/40 dark:hover:border-[#A78BFA]/40'
                    }`}
                  >
                    <p className="text-xs font-bold text-[#1E1B2E] dark:text-[#F5F3FF]">{pt.label}</p>
                    <p className="text-[10px] text-[#5B5478] dark:text-[#A9A2C6] mt-0.5">{pt.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Gameplay Toggles */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5B5478] dark:text-[#A9A2C6]">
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
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#7C3AED]/12 dark:border-[#A78BFA]/16 bg-[#FAF8FF] dark:bg-[#241E3A] px-3.5 py-2.5 cursor-pointer"
              >
                <div>
                  <p className="text-xs font-semibold text-[#1E1B2E] dark:text-[#F5F3FF]">
                    {item.label}
                  </p>
                  <p className="text-[11px] text-[#5B5478] dark:text-[#A9A2C6]">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings[item.key]}
                  onChange={(e) => onUpdateSettings({ [item.key]: e.target.checked })}
                  className="w-4 h-4 accent-[#7C3AED] dark:accent-[#A78BFA] shrink-0"
                />
              </label>
            ))}
          </div>

          {/* Sharded Puzzle Dataset & CDN Override */}
          <div className="rounded-2xl border border-[#7C3AED]/14 dark:border-[#A78BFA]/18 bg-[#FAF8FF] dark:bg-[#241E3A] p-4 space-y-3">
            <div className="flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-[#7C3AED] dark:text-[#A78BFA]" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5B5478] dark:text-[#A9A2C6]">
                Sharded Puzzle Dataset
              </h3>
            </div>

            {manifest && (
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-white dark:bg-[#1A162B] border border-[#7C3AED]/12 dark:border-[#A78BFA]/14 p-2.5">
                  <span className="text-[10px] text-[#5B5478] dark:text-[#A9A2C6] block">
                    Indexed Puzzles
                  </span>
                  <span className="font-bold tabular-nums text-[#1E1B2E] dark:text-[#F5F3FF]">
                    {manifest.totalPuzzles.toLocaleString()} ({manifest.shards.length} shards)
                  </span>
                </div>
                <div className="rounded-xl bg-white dark:bg-[#1A162B] border border-[#7C3AED]/12 dark:border-[#A78BFA]/14 p-2.5">
                  <span className="text-[10px] text-[#5B5478] dark:text-[#A9A2C6] block">
                    Loaded On Demand
                  </span>
                  <span className="font-bold tabular-nums text-[#7C3AED] dark:text-[#A78BFA]">
                    {loadedShards.length} / {manifest.shards.length} shards
                  </span>
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-[#1E1B2E] dark:text-[#F5F3FF] mb-1">
                External Shard Base URL (Optional CDN / GitHub Release)
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={customUrlDraft}
                  onChange={(e) => setCustomUrlDraft(e.target.value)}
                  placeholder="Default: ./puzzles (bundled shards)"
                  className="flex-1 px-3 py-1.5 rounded-xl text-xs bg-white dark:bg-[#1A162B] border border-[#7C3AED]/20 dark:border-[#A78BFA]/25 text-[#1E1B2E] dark:text-[#F5F3FF] focus:outline-none focus:ring-2 focus:ring-[#A78BFA]"
                />
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ customPuzzleBaseUrl: customUrlDraft.trim() })}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#7C3AED] dark:bg-[#A78BFA] text-white dark:text-[#0F0D1A] hover:opacity-90 transition-opacity"
                >
                  Apply
                </button>
              </div>
              <p className="text-[10px] text-[#5B5478] dark:text-[#A9A2C6] mt-1">
                Point to any CORS-enabled directory containing <code>manifest.json</code> and band shard JSON chunks. Leave empty to use local shards.
              </p>
            </div>
          </div>

          {/* About baraka.chess */}
          <div className="rounded-2xl border border-[#7C3AED]/12 dark:border-[#A78BFA]/15 bg-[#FAF8FF] dark:bg-[#241E3A]/60 p-3.5 text-xs space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-[#1E1B2E] dark:text-[#F5F3FF]">
              <Info className="w-3.5 h-3.5 text-[#7C3AED] dark:text-[#A78BFA]" />
              About baraka.chess
            </div>
            <p className="text-[11px] text-[#5B5478] dark:text-[#A9A2C6] leading-relaxed">
              Compatible with the open Lichess Puzzle Database (CC0 Public Domain).
            </p>
            <a
              href="https://mohammed-el-baraka.github.io/baraka.chess/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7C3AED] dark:text-[#A78BFA] hover:underline"
            >
              https://mohammed-el-baraka.github.io/baraka.chess/
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
