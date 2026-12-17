import { Chess, type Square, type PieceSymbol } from 'chess.js';
import type { Key } from '@lichess-org/chessground/types';
import type { PlyNode, Puzzle, SideColor } from '../types/puzzle';

export interface ParsedUci {
  from: Square;
  to: Square;
  promotion?: PieceSymbol;
}

export function parseUci(uci: string): ParsedUci {
  const from = uci.slice(0, 2) as Square;
  const to = uci.slice(2, 4) as Square;
  const promotion = uci.length === 5 ? (uci[4] as PieceSymbol) : undefined;
  return { from, to, promotion };
}

export function formatUci(from: string, to: string, promotion?: string): string {
  return `${from}${to}${promotion ?? ''}`;
}

export function getPlayerColorFromPuzzle(puzzle: Puzzle): SideColor {
  // Lichess convention: puzzle.fen is BEFORE opponent's setup move (moves[0]).
  // Therefore, the player plays the opposite color of puzzle.fen's active side.
  const chess = new Chess(puzzle.fen);
  return chess.turn() === 'w' ? 'black' : 'white';
}

export function getLegalDests(chess: Chess): Map<Key, Key[]> {
  const dests = new Map<Key, Key[]>();
  const moves = chess.moves({ verbose: true });
  for (const m of moves) {
    const from = m.from as Key;
    const to = m.to as Key;
    const list = dests.get(from);
    if (list) {
      if (!list.includes(to)) list.push(to);
    } else {
      dests.set(from, [to]);
    }
  }
  return dests;
}

export function isPromotionMove(chess: Chess, from: string, to: string): boolean {
  const piece = chess.get(from as Square);
  if (!piece || piece.type !== 'p') return false;
  const targetRank = to[1];
  return (piece.color === 'w' && targetRank === '8') || (piece.color === 'b' && targetRank === '1');
}

/**
 * Computes the complete mainline timeline for a puzzle:
 * - ply 0: initial FEN before setup move
 * - ply 1: position after opponent's setup move (moves[0]) — player's first turn
 * - ply 2..N: subsequent player and opponent moves in the solution
 */
export function computeSolutionTimeline(puzzle: Puzzle): PlyNode[] {
  const chess = new Chess(puzzle.fen);
  const timeline: PlyNode[] = [
    {
      ply: 0,
      fen: chess.fen(),
      isCheck: chess.inCheck(),
      isCheckmate: chess.isCheckmate(),
      isCapture: false,
    },
  ];

  for (let i = 0; i < puzzle.moves.length; i++) {
    const uci = puzzle.moves[i];
    const parsed = parseUci(uci);
    const result = chess.move(parsed);
    if (!result) break;
    timeline.push({
      ply: i + 1,
      fen: chess.fen(),
      uci,
      san: result.san,
      from: result.from,
      to: result.to,
      color: result.color,
      isCheck: chess.inCheck(),
      isCheckmate: chess.isCheckmate(),
      isCapture: Boolean(result.captured),
    });
  }

  return timeline;
}

export interface MoveValidationResult {
  legal: boolean;
  correct: boolean;
  isAlternateMate: boolean;
  isCapture: boolean;
  isCheck: boolean;
  isCheckmate: boolean;
  isPromotion: boolean;
  san?: string;
  fen?: string;
  uci: string;
}

/**
 * Validates a player's candidate move against the expected UCI move at the current ply.
 * Accepts either an exact UCI match OR any legal move that delivers immediate checkmate.
 */
export function validatePlayerMove(
  currentFen: string,
  from: string,
  to: string,
  expectedUci: string,
  promotion?: PieceSymbol,
): MoveValidationResult {
  const chess = new Chess(currentFen);
  const candidateUci = formatUci(from, to, promotion);

  let moveResult;
  try {
    moveResult = chess.move({
      from: from as Square,
      to: to as Square,
      ...(promotion ? { promotion } : {}),
    });
  } catch {
    return {
      legal: false,
      correct: false,
      isAlternateMate: false,
      isCapture: false,
      isCheck: false,
      isCheckmate: false,
      isPromotion: false,
      uci: candidateUci,
    };
  }

  if (!moveResult) {
    return {
      legal: false,
      correct: false,
      isAlternateMate: false,
      isCapture: false,
      isCheck: false,
      isCheckmate: false,
      isPromotion: false,
      uci: candidateUci,
    };
  }

  const exactMatch = candidateUci === expectedUci;
  const isCheckmate = chess.isCheckmate();
  const isAlternateMate = !exactMatch && isCheckmate;

  return {
    legal: true,
    correct: exactMatch || isAlternateMate,
    isAlternateMate,
    isCapture: Boolean(moveResult.captured),
    isCheck: chess.inCheck(),
    isCheckmate,
    isPromotion: Boolean(moveResult.promotion),
    san: moveResult.san,
    fen: chess.fen(),
    uci: candidateUci,
  };
}

export function getLichessAnalysisUrl(fen: string, orientation: SideColor): string {
  const encodedFen = fen.trim().replace(/\s+/g, '_');
  return `https://lichess.org/analysis/${encodedFen}?color=${orientation}`;
}
