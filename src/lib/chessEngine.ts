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
  const turnToken = puzzle.fen.split(' ')[1];
  if (turnToken === 'w') return 'black';
  if (turnToken === 'b') return 'white';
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

/**
 * Checks if `attacker` can force checkmate in 1 move against EVERY legal defender reply
 * from `chess` (where it is currently the defender's turn).
 * If true, returns the defender's most stubborn reply + attacker's mating response!
 */
function proveForcedMateInOneAfterReply(
  chess: Chess,
  attacker: 'w' | 'b',
): { defenderReplyUci: string; matingUci: string } | null {
  if (chess.turn() === attacker || chess.isGameOver()) return null;
  const defenderMoves = chess.moves({ verbose: true });
  if (defenderMoves.length === 0) return null;

  let chosenReplyUci = '';
  let chosenMateUci = '';
  let fewestMatesForDefenderReply = Infinity;

  for (const defMove of defenderMoves) {
    chess.move(defMove);
    if (chess.isDraw()) {
      chess.undo();
      return null;
    }

    const attackerMoves = chess.moves({ verbose: true });
    let mateOptions = 0;
    let firstMateUci = '';

    for (const attMove of attackerMoves) {
      chess.move(attMove);
      const mated = chess.isCheckmate();
      chess.undo();
      if (mated) {
        mateOptions++;
        if (!firstMateUci) {
          firstMateUci = formatUci(attMove.from, attMove.to, attMove.promotion);
        }
      }
    }

    chess.undo();
    if (mateOptions === 0) {
      // Defender has an escape that avoids Mate in 1!
      return null;
    }

    if (mateOptions < fewestMatesForDefenderReply) {
      fewestMatesForDefenderReply = mateOptions;
      chosenReplyUci = formatUci(defMove.from, defMove.to, defMove.promotion);
      chosenMateUci = firstMateUci;
    }
  }

  return {
    defenderReplyUci: chosenReplyUci,
    matingUci: chosenMateUci,
  };
}

export interface MoveValidationResult {
  legal: boolean;
  correct: boolean;
  isAlternateMate: boolean;
  alternateContinuation?: [string, string]; // [defenderReplyUci, matingUci] for alternate Mate in 2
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
 * Accepts:
 *   1. Exact UCI match with the solution line
 *   2. Any legal move that delivers immediate checkmate (Mate in 1)
 *   3. When 2 player moves remain in a checkmate puzzle (Mate in 2), any legal move
 *      that provably forces checkmate on the very next move against ALL opponent replies.
 */
export function validatePlayerMove(
  currentFen: string,
  from: string,
  to: string,
  expectedUci: string,
  promotion?: PieceSymbol,
  options?: { allowAlternateMateIn2?: boolean },
): MoveValidationResult {
  const chess = new Chess(currentFen);
  const attackerColor = chess.turn();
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
  let isAlternateMate = !exactMatch && isCheckmate;
  let alternateContinuation: [string, string] | undefined;

  if (!exactMatch && !isCheckmate && options?.allowAlternateMateIn2) {
    const forced = proveForcedMateInOneAfterReply(chess, attackerColor);
    if (forced) {
      isAlternateMate = true;
      alternateContinuation = [forced.defenderReplyUci, forced.matingUci];
    }
  }

  return {
    legal: true,
    correct: exactMatch || isAlternateMate,
    isAlternateMate,
    ...(alternateContinuation ? { alternateContinuation } : {}),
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
