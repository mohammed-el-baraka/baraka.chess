import { useEffect, useState } from 'react';
import { Check, Database, ExternalLink, Globe, Info, Palette, Settings, X } from 'lucide-react';
import type {
  BoardThemeId,
  PieceThemeId,
  PuzzleManifest,
  UserSettings,
} from '../types/puzzle';
import { LANGUAGE_OPTIONS, UI_STRINGS, type AppLanguage } from '../lib/i18n';
import { puzzleRepo } from '../lib/puzzleLoader';

interface SettingsModalProps {
  open: boolean;
  settings: UserSettings;
  manifest: PuzzleManifest | null;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
}

const BOARD_THEMES: Array<{ id: BoardThemeId; label: string; light: string; dark: string }> = [
  { id: 'forest', label: 'Forest', light: '#EDF3E8', dark: '#4B8062' },
  { id: 'walnut', label: 'Walnut', light: '#ebd7b7', dark: '#b58863' },
  { id: 'slate', label: 'Slate', light: '#dce4ec', dark: '#6c88a6' },
  { id: 'amethyst', label: 'Amethyst', light: '#F3EFFD', dark: '#A78BFA' },
  { id: 'marble', label: 'Marble', light: '#ece9e4', dark: '#9b968e' },
  { id: 'obsidian', label: 'Obsidian', light: '#8c96a6', dark: '#434c5c' },
];

const PIECE_THEMES: Array<{
  id: PieceThemeId;
  label: string;
  desc: string;
  whiteFill: string;
  whiteStroke: string;
  blackFill: string;
  blackStroke: string;
}> = [
  {
    id: 'cburnett',
    label: 'Classic Staunton',
    desc: 'Crisp tournament vector pieces',
    whiteFill: '#ffffff',
    whiteStroke: '#18181b',
    blackFill: '#1f2421',
    blackStroke: '#f4f4f5',
  },
  {
    id: 'contrast',
    label: 'Bold Contrast',
    desc: 'High-contrast tournament outlines',
    whiteFill: '#f8fafc',
    whiteStroke: '#09090b',
    blackFill: '#09090b',
    blackStroke: '#ffffff',
  },
  {
    id: 'warm',
    label: 'Antique Ivory',
    desc: 'Warm wood & parchment piece finish',
    whiteFill: '#fef3c7',
    whiteStroke: '#451a03',
    blackFill: '#3b2314',
    blackStroke: '#fde68a',
  },
  {
    id: 'emerald',
    label: 'Barkok Emerald',
    desc: 'Signature botanical jade & charcoal',
    whiteFill: '#ecfdf5',
    whiteStroke: '#064e3b',
    blackFill: '#122b22',
    blackStroke: '#a7f3d0',
  },
];

function PreviewPieceRow({
  lightSq,
  darkSq,
  whiteFill,
  whiteStroke,
  blackFill,
  blackStroke,
}: {
  lightSq: string;
  darkSq: string;
  whiteFill: string;
  whiteStroke: string;
  blackFill: string;
  blackStroke: string;
}) {
  return (
    <div
      className="grid grid-cols-3 h-12 w-full rounded-xl overflow-hidden border border-black/15"
      dir="ltr"
    >
      {/* White King on Dark Square */}
      <div className="flex items-center justify-center p-1" style={{ backgroundColor: darkSq }}>
        <svg viewBox="0 0 45 45" className="w-9 h-9" aria-hidden="true">
          <g
            fill={whiteFill}
            stroke={whiteStroke}
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M22.5 11.63V6M20 8h5" fill="none" />
            <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" />
            <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" />
          </g>
        </svg>
      </div>
      {/* White Knight on Light Square */}
      <div className="flex items-center justify-center p-1" style={{ backgroundColor: lightSq }}>
        <svg viewBox="0 0 45 45" className="w-9 h-9" aria-hidden="true">
          <g
            fill={whiteFill}
            stroke={whiteStroke}
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" />
            <path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.04-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.99-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.99 2.5-3c1 0 1 3 1 3" />
          </g>
        </svg>
      </div>
      {/* Black Queen on Dark Square */}
      <div className="flex items-center justify-center p-1" style={{ backgroundColor: darkSq }}>
        <svg viewBox="0 0 45 45" className="w-9 h-9" aria-hidden="true">
          <g
            fill={blackFill}
            stroke={blackStroke}
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="6" cy="12" r="2.5" />
            <circle cx="14" cy="9" r="2.5" />
            <circle cx="22.5" cy="8" r="2.5" />
            <circle cx="31" cy="9" r="2.5" />
            <circle cx="39" cy="12" r="2.5" />
            <path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z" />
            <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" />
          </g>
        </svg>
      </div>
    </div>
  );
}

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

  const lang: AppLanguage = settings.language || 'en';
  const ui = UI_STRINGS[lang];
  const loadedShards = puzzleRepo.getLoadedShardIds();
  const activeBoard = BOARD_THEMES.find((b) => b.id === settings.boardTheme) ?? BOARD_THEMES[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#151C18]/70 p-3 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={ui.settingsTitle}
    >
      <div
        className="w-full max-w-lg max-h-[90dvh] rounded-3xl bg-white dark:bg-[#1C261F] border border-[#E2E6DE] dark:border-[#344237] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#E2E6DE] dark:border-[#344237] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-[#236349] dark:text-[#AAD4AD]" />
            <h2 className="text-base font-bold text-[#202B27] dark:text-[#EEF3E9]">
              {ui.settingsTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings modal"
            className="p-1.5 rounded-full text-[#52605A] dark:text-[#BECABE] hover:text-[#202B27] dark:hover:text-[#EEF3E9] hover:bg-[#EDF3E8] dark:hover:bg-[#202B23]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto slim-scroll p-5 space-y-6">
          {/* 1. Language Picker (English · Français · العربية) */}
          <div>
            <div className="flex items-center gap-1.5 mb-2.5">
              <Globe className="w-3.5 h-3.5 text-[#236349] dark:text-[#AAD4AD]" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#52605A] dark:text-[#BECABE]">
                {ui.languageLabel}
              </h3>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {LANGUAGE_OPTIONS.map((opt) => {
                const active = lang === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateSettings({ language: opt.id })}
                    className={`py-2.5 px-3 rounded-2xl border text-xs font-bold transition-all ${
                      active
                        ? 'border-[#236349] dark:border-[#AAD4AD] bg-[#EDF3E8] dark:bg-[#26362A] text-[#236349] dark:text-[#EEF3E9]'
                        : 'border-[#E2E6DE] dark:border-[#344237] text-[#202B27] dark:text-[#EEF3E9] hover:border-[#236349]/40'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Spacious 4x4 Chessboard Palette Chooser */}
          <div>
            <div className="flex items-center gap-1.5 mb-2.5">
              <Palette className="w-3.5 h-3.5 text-[#236349] dark:text-[#AAD4AD]" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#52605A] dark:text-[#BECABE]">
                {ui.boardThemeHeading}
              </h3>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {BOARD_THEMES.map((bt) => {
                const active = settings.boardTheme === bt.id;
                return (
                  <button
                    key={bt.id}
                    type="button"
                    onClick={() => onUpdateSettings({ boardTheme: bt.id })}
                    className={`flex flex-col items-center gap-2 p-2.5 rounded-2xl border transition-all ${
                      active
                        ? 'border-[#236349] dark:border-[#AAD4AD] bg-[#EDF3E8] dark:bg-[#26362A] ring-1 ring-[#236349]/40 dark:ring-[#AAD4AD]/50'
                        : 'border-[#E2E6DE] dark:border-[#344237] hover:border-[#236349]/50 dark:hover:border-[#AAD4AD]/50'
                    }`}
                  >
                    <div
                      className="w-12 h-12 rounded-lg overflow-hidden grid grid-cols-4 grid-rows-4 border border-black/20"
                      dir="ltr"
                    >
                      {Array.from({ length: 16 }, (_, idx) => {
                        const r = Math.floor(idx / 4);
                        const c = idx % 4;
                        const isLight = (r + c) % 2 === 0;
                        const isGoldHighlight = active && r === 1 && c === 2;
                        return (
                          <span
                            key={idx}
                            style={{
                              backgroundColor: isGoldHighlight
                                ? '#DBBC7B'
                                : isLight
                                  ? bt.light
                                  : bt.dark,
                            }}
                          />
                        );
                      })}
                    </div>
                    <span className="text-xs font-bold text-[#202B27] dark:text-[#EEF3E9]">
                      {bt.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Visual Chess Piece Style Chooser (Renders ACTUAL King, Knight, Queen on Board!) */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#52605A] dark:text-[#BECABE] mb-2.5">
              {ui.pieceThemeHeading}
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {PIECE_THEMES.map((pt) => {
                const active = settings.pieceTheme === pt.id;
                return (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => onUpdateSettings({ pieceTheme: pt.id })}
                    className={`text-start p-3 rounded-2xl border transition-all space-y-2 ${
                      active
                        ? 'border-[#236349] dark:border-[#AAD4AD] bg-[#EDF3E8] dark:bg-[#26362A]'
                        : 'border-[#E2E6DE] dark:border-[#344237] hover:border-[#236349]/50 dark:hover:border-[#AAD4AD]/50'
                    }`}
                  >
                    <PreviewPieceRow
                      lightSq={activeBoard.light}
                      darkSq={activeBoard.dark}
                      whiteFill={pt.whiteFill}
                      whiteStroke={pt.whiteStroke}
                      blackFill={pt.blackFill}
                      blackStroke={pt.blackStroke}
                    />
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-xs font-bold text-[#202B27] dark:text-[#EEF3E9]">
                        {pt.label}
                      </p>
                      {active && <Check className="w-3.5 h-3.5 text-[#236349] dark:text-[#AAD4AD]" />}
                    </div>
                    <p className="text-[10px] text-[#63716A] dark:text-[#A5B4A5]">{pt.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Gameplay Toggles */}
          <div className="space-y-2">
            {[
              {
                key: 'soundEnabled' as const,
                label: ui.soundLabel,
                desc: ui.soundDesc,
              },
              {
                key: 'autoAdvance' as const,
                label: ui.autoAdvanceLabel,
                desc: ui.autoAdvanceDesc,
              },
              {
                key: 'showObjectiveHint' as const,
                label: ui.showObjectiveLabel,
                desc: ui.showObjectiveDesc,
              },
              {
                key: 'showCoordinates' as const,
                label: ui.showCoordsLabel,
                desc: ui.showCoordsDesc,
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#E2E6DE] dark:border-[#344237] bg-[#FAFAF7] dark:bg-[#202B23] px-3.5 py-2.5 cursor-pointer"
              >
                <div>
                  <p className="text-xs font-semibold text-[#202B27] dark:text-[#EEF3E9]">
                    {item.label}
                  </p>
                  <p className="text-[11px] text-[#63716A] dark:text-[#A5B4A5]">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings[item.key]}
                  onChange={(e) => onUpdateSettings({ [item.key]: e.target.checked })}
                  className="w-4 h-4 accent-[#236349] dark:accent-[#AAD4AD] shrink-0"
                />
              </label>
            ))}
          </div>

          {/* 5. Sharded Dataset Info */}
          <div className="rounded-2xl border border-[#E2E6DE] dark:border-[#344237] bg-[#FAFAF7] dark:bg-[#202B23] p-4 space-y-3">
            <div className="flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-[#236349] dark:text-[#AAD4AD]" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#52605A] dark:text-[#BECABE]">
                Stockfish-Verified Shards
              </h3>
            </div>

            {manifest && (
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-white dark:bg-[#1C261F] border border-[#E2E6DE] dark:border-[#344237] p-2.5">
                  <span className="text-[10px] text-[#63716A] dark:text-[#A5B4A5] block">
                    Indexed Puzzles
                  </span>
                  <span className="font-bold tabular-nums text-[#202B27] dark:text-[#EEF3E9]">
                    {manifest.totalPuzzles.toLocaleString()} ({manifest.shards.length} shards)
                  </span>
                </div>
                <div className="rounded-xl bg-white dark:bg-[#1C261F] border border-[#E2E6DE] dark:border-[#344237] p-2.5">
                  <span className="text-[10px] text-[#63716A] dark:text-[#A5B4A5] block">
                    Active in RAM
                  </span>
                  <span className="font-bold tabular-nums text-[#236349] dark:text-[#AAD4AD]">
                    {loadedShards.length} / {manifest.shards.length} shards
                  </span>
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="url"
                value={customUrlDraft}
                onChange={(e) => setCustomUrlDraft(e.target.value)}
                placeholder="Default: ./puzzles (bundled v2 shards)"
                className="flex-1 px-3 py-1.5 rounded-xl text-xs bg-white dark:bg-[#1C261F] border border-[#E2E6DE] dark:border-[#344237] text-[#202B27] dark:text-[#EEF3E9] focus:outline-none focus:ring-2 focus:ring-[#236349]"
              />
              <button
                type="button"
                onClick={() => onUpdateSettings({ customPuzzleBaseUrl: customUrlDraft.trim() })}
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#236349] dark:bg-[#AAD4AD] text-white dark:text-[#151C18]"
              >
                Apply
              </button>
            </div>
          </div>

          {/* 6. About Barkok Chess */}
          <div className="rounded-2xl border border-[#E2E6DE] dark:border-[#344237] bg-[#FAFAF7] dark:bg-[#202B23] p-3.5 text-xs space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-[#202B27] dark:text-[#EEF3E9]">
              <Info className="w-3.5 h-3.5 text-[#236349] dark:text-[#AAD4AD]" />
              {ui.appName} · v2.0.0
            </div>
            <p className="text-[11px] text-[#52605A] dark:text-[#BECABE] leading-relaxed">
              Puzzles curated from the open Lichess Puzzle Database (CC0 Public Domain) &amp; independently verified with Stockfish 19.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="https://github.com/mohammed-el-baraka/barkok-chess"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#236349] dark:text-[#AAD4AD] hover:underline"
              >
                GitHub
                <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href="./privacy-policy.html"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#236349] dark:text-[#AAD4AD] hover:underline"
              >
                Privacy Policy
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
