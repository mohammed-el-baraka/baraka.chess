import { useEffect, useRef, useState } from 'react';
import { Chessground } from '@lichess-org/chessground';
import type { Api } from '@lichess-org/chessground/api';
import type { Config } from '@lichess-org/chessground/config';
import type { DrawShape } from '@lichess-org/chessground/draw';
import type { Key } from '@lichess-org/chessground/types';
import type { PieceSymbol } from 'chess.js';
import type { BoardThemeId, PieceThemeId, SideColor } from '../types/puzzle';

export interface PendingPromotion {
  from: string;
  to: string;
  color: SideColor;
}

interface ChessBoardProps {
  fen: string;
  orientation: SideColor;
  turnColor: SideColor;
  dests: Map<Key, Key[]>;
  movableColor: SideColor | 'both' | undefined;
  lastMove?: [Key, Key];
  inCheck?: boolean;
  shapes?: DrawShape[];
  boardTheme: BoardThemeId;
  pieceTheme: PieceThemeId;
  showCoordinates: boolean;
  shakeKey?: number;
  pendingPromotion: PendingPromotion | null;
  onMove: (from: string, to: string) => void;
  onSelectPromotion: (piece: PieceSymbol) => void;
  onCancelPromotion: () => void;
}

const PROMOTION_PIECES: Array<{ symbol: PieceSymbol; label: string; keyHint: string }> = [
  { symbol: 'q', label: 'Queen', keyHint: 'Q' },
  { symbol: 'r', label: 'Rook', keyHint: 'R' },
  { symbol: 'b', label: 'Bishop', keyHint: 'B' },
  { symbol: 'n', label: 'Knight', keyHint: 'N' },
];

function PieceSvgIcon({ symbol, color }: { symbol: PieceSymbol; color: SideColor }) {
  const fill = color === 'white' ? '#ffffff' : '#18181b';
  const stroke = color === 'white' ? '#18181b' : '#f4f4f5';

  switch (symbol) {
    case 'q':
      return (
        <svg viewBox="0 0 45 45" className="w-10 h-10 sm:w-11 sm:h-11" aria-hidden="true">
          <g fill={fill} stroke={stroke} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="6" cy="12" r="2.6" />
            <circle cx="14" cy="9" r="2.6" />
            <circle cx="22.5" cy="8" r="2.6" />
            <circle cx="31" cy="9" r="2.6" />
            <circle cx="39" cy="12" r="2.6" />
            <path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z" />
            <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" />
          </g>
        </svg>
      );
    case 'r':
      return (
        <svg viewBox="0 0 45 45" className="w-10 h-10 sm:w-11 sm:h-11" aria-hidden="true">
          <g fill={fill} stroke={stroke} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 39h27v-3H9v3zm3-3v-4h21v4H12zm-1-22V9h4v2h5V9h5v2h5V9h4v5" />
            <path d="M34 14l-3 3H14l-3-3" />
            <path d="M31 17v12.5H14V17" />
            <path d="M31 29.5l1.5 2.5h-20l1.5-2.5" />
          </g>
        </svg>
      );
    case 'b':
      return (
        <svg viewBox="0 0 45 45" className="w-10 h-10 sm:w-11 sm:h-11" aria-hidden="true">
          <g fill={fill} stroke={stroke} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.94 3-2 3-2z" />
            <path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z" />
            <circle cx="22.5" cy="8" r="2.5" />
            <path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" fill="none" />
          </g>
        </svg>
      );
    case 'n':
    default:
      return (
        <svg viewBox="0 0 45 45" className="w-10 h-10 sm:w-11 sm:h-11" aria-hidden="true">
          <g fill={fill} stroke={stroke} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" />
            <path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.04-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.99-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.99 2.5-3c1 0 1 3 1 3" />
          </g>
        </svg>
      );
  }
}

export function ChessBoard({
  fen,
  orientation,
  turnColor,
  dests,
  movableColor,
  lastMove,
  inCheck = false,
  shapes = [],
  boardTheme,
  pieceTheme,
  showCoordinates,
  shakeKey = 0,
  pendingPromotion,
  onMove,
  onSelectPromotion,
  onCancelPromotion,
}: ChessBoardProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const apiRef = useRef<Api | null>(null);
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;
  const [isShaking, setIsShaking] = useState(false);

  useEffect(() => {
    if (shakeKey <= 0) return;
    setIsShaking(true);
    const timer = window.setTimeout(() => setIsShaking(false), 360);
    return () => window.clearTimeout(timer);
  }, [shakeKey]);

  // Initialize chessground once
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const initialConfig: Config = {
      fen,
      orientation,
      turnColor,
      coordinates: true,
      animation: {
        enabled: true,
        duration: 210,
      },
      highlight: {
        lastMove: true,
        check: true,
      },
      draggable: {
        enabled: true,
        showGhost: true,
        distance: 3,
      },
      selectable: {
        enabled: true,
      },
      premovable: {
        enabled: false,
      },
      drawable: {
        enabled: true,
        visible: true,
        eraseOnMovablePieceClick: true,
        autoShapes: shapes,
      },
      movable: {
        free: false,
        color: movableColor,
        dests,
        showDests: true,
        events: {
          after: (orig, dest) => {
            onMoveRef.current(orig, dest);
          },
        },
      },
    };

    const api = Chessground(el, initialConfig);
    apiRef.current = api;

    const resizeObserver = new ResizeObserver(() => {
      api.redrawAll();
    });
    resizeObserver.observe(el);

    return () => {
      resizeObserver.disconnect();
      api.destroy();
      apiRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Synchronize board state reactively
  useEffect(() => {
    const api = apiRef.current;
    if (!api) return;

    api.set({
      fen,
      orientation,
      turnColor,
      lastMove,
      check: inCheck ? turnColor : false,
      movable: {
        free: false,
        color: pendingPromotion ? undefined : movableColor,
        dests: pendingPromotion ? new Map() : dests,
        showDests: true,
      },
      drawable: {
        autoShapes: shapes,
      },
    });
  }, [fen, orientation, turnColor, dests, movableColor, lastMove, inCheck, shapes, pendingPromotion]);

  // Keyboard support for promotion dialog
  useEffect(() => {
    if (!pendingPromotion) return;
    const handleKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'escape') {
        e.preventDefault();
        onCancelPromotion();
      } else if (k === 'q' || k === 'r' || k === 'b' || k === 'n') {
        e.preventDefault();
        onSelectPromotion(k as PieceSymbol);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [pendingPromotion, onCancelPromotion, onSelectPromotion]);

  const shellClasses = [
    'baraka-board-shell',
    `board-theme-${boardTheme}`,
    `piece-theme-${pieceTheme}`,
    showCoordinates ? '' : 'hide-coords',
    isShaking ? 'baraka-board-shake' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={`${shellClasses} rounded-2xl shadow-[0_14px_40px_rgba(15,13,26,0.42)] ring-1 ring-[#7C3AED]/15 dark:ring-[#A78BFA]/20`}
      data-testid="chess-board"
    >
      <div ref={containerRef} className="w-full h-full" />

      {/* Accessible Pawn Promotion Picker Overlay */}
      {pendingPromotion && (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center rounded-xl bg-black/55 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Choose pawn promotion piece"
          onClick={onCancelPromotion}
        >
          <div
            className="w-full max-w-[300px] rounded-2xl bg-white dark:bg-[#1A162B] border border-[#7C3AED]/20 dark:border-[#A78BFA]/25 shadow-2xl p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold text-[#1E1B2E] dark:text-[#F5F3FF]">
                Promote pawn to
              </p>
              <button
                type="button"
                onClick={onCancelPromotion}
                className="text-xs font-medium text-[#5B5478] hover:text-[#1E1B2E] dark:text-[#A9A2C6] dark:hover:text-[#F5F3FF] px-2 py-1 rounded-lg hover:bg-[#EDE9FE] dark:hover:bg-[#241E3A]"
              >
                Cancel
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {PROMOTION_PIECES.map(({ symbol, label, keyHint }) => (
                <button
                  key={symbol}
                  type="button"
                  onClick={() => onSelectPromotion(symbol)}
                  aria-label={`Promote to ${label}`}
                  className="group flex flex-col items-center justify-center gap-1 rounded-xl border border-[#7C3AED]/15 dark:border-[#A78BFA]/20 bg-[#FAF8FF] dark:bg-[#241E3A] hover:border-[#7C3AED] dark:hover:border-[#A78BFA] hover:bg-[#EDE9FE] dark:hover:bg-[#3B2D6E] active:scale-95 transition-all p-2 focus:outline-none focus:ring-2 focus:ring-[#A78BFA]"
                >
                  <PieceSvgIcon symbol={symbol} color={pendingPromotion.color} />
                  <span className="text-[11px] font-semibold text-[#1E1B2E] dark:text-[#F5F3FF] group-hover:text-[#7C3AED] dark:group-hover:text-[#A78BFA]">
                    {label}
                  </span>
                  <span className="hidden sm:inline text-[10px] text-[#5B5478] dark:text-[#A9A2C6] font-mono">
                    [{keyHint}]
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
