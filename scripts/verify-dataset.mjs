#!/usr/bin/env node
/**
 * Verifies the built sharded puzzle dataset in public/puzzles/.
 * Checks manifest consistency, FEN validity, move legality, checkmate tags,
 * and (optionally with --deep) tactical soundness via alpha-beta search.
 */

import fs from 'node:fs';
import path from 'node:path';
import { Chess } from 'chess.js';

const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };

function evaluateMaterial(chess, perspective) {
  if (chess.isCheckmate()) {
    return chess.turn() === perspective ? -100000 : 100000;
  }
  if (chess.isDraw()) return 0;

  let score = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = board[r][c];
      if (!sq) continue;
      let val = PIECE_VALUES[sq.type] || 0;
      // Small bonus for advanced pawns
      if (sq.type === 'p') {
        const rankProgress = sq.color === 'w' ? 7 - r : r;
        if (rankProgress >= 5) val += (rankProgress - 4) * 35;
      }
      score += sq.color === perspective ? val : -val;
    }
  }
  return score;
}

function moveOrderScore(move) {
  let s = 0;
  if (move.captured) s += 10 * (PIECE_VALUES[move.captured] || 100) - (PIECE_VALUES[move.piece] || 0);
  if (move.promotion) s += 800;
  if (move.san.includes('+')) s += 400;
  if (move.san.includes('#')) s += 5000;
  return s;
}

function quiesce(chess, alpha, beta, perspective, qDepth) {
  const standPat = evaluateMaterial(chess, perspective);
  if (qDepth <= 0 || chess.isGameOver()) return standPat;

  const isMax = chess.turn() === perspective;
  if (isMax) {
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;
  } else {
    if (standPat <= alpha) return alpha;
    if (standPat < beta) beta = standPat;
  }

  const moves = chess
    .moves({ verbose: true })
    .filter((m) => m.captured || m.promotion)
    .sort((a, b) => moveOrderScore(b) - moveOrderScore(a));

  if (isMax) {
    for (const m of moves) {
      chess.move(m);
      const score = quiesce(chess, alpha, beta, perspective, qDepth - 1);
      chess.undo();
      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }
    return alpha;
  } else {
    for (const m of moves) {
      chess.move(m);
      const score = quiesce(chess, alpha, beta, perspective, qDepth - 1);
      chess.undo();
      if (score <= alpha) return alpha;
      if (score < beta) beta = score;
    }
    return beta;
  }
}

function search(chess, depth, alpha, beta, perspective, ply = 0) {
  if (chess.isCheckmate()) {
    return chess.turn() === perspective ? -(100000 - ply) : 100000 - ply;
  }
  if (chess.isDraw()) return 0;
  if (depth <= 0) return quiesce(chess, alpha, beta, perspective, 4);

  const moves = chess.moves({ verbose: true }).sort((a, b) => moveOrderScore(b) - moveOrderScore(a));
  const isMax = chess.turn() === perspective;

  if (isMax) {
    let best = -Infinity;
    for (const m of moves) {
      chess.move(m);
      const score = search(chess, depth - 1, alpha, beta, perspective, ply + 1);
      chess.undo();
      if (score > best) best = score;
      if (score > alpha) alpha = score;
      if (alpha >= beta) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const m of moves) {
      chess.move(m);
      const score = search(chess, depth - 1, alpha, beta, perspective, ply + 1);
      chess.undo();
      if (score < best) best = score;
      if (score < beta) beta = score;
      if (alpha >= beta) break;
    }
    return best;
  }
}

function canForceMateIn(chess, movesRemaining, attacker) {
  if (chess.isCheckmate()) return chess.turn() !== attacker;
  if (chess.isDraw() || movesRemaining <= 0) return false;

  const moves = chess.moves({ verbose: true }).sort((a, b) => moveOrderScore(b) - moveOrderScore(a));
  if (chess.turn() === attacker) {
    for (const m of moves) {
      chess.move(m);
      if (chess.isCheckmate()) {
        chess.undo();
        return true;
      }
      if (movesRemaining > 1 && canForceMateIn(chess, movesRemaining - 1, attacker)) {
        chess.undo();
        return true;
      }
      chess.undo();
    }
    return false;
  } else {
    // Defender: ALL legal replies must still allow attacker to force mate
    if (moves.length === 0) return false;
    for (const m of moves) {
      chess.move(m);
      const mated = canForceMateIn(chess, movesRemaining, attacker);
      chess.undo();
      if (!mated) return false;
    }
    return true;
  }
}

function uciToMoveObj(uci) {
  return {
    from: uci.slice(0, 2),
    to: uci.slice(2, 4),
    ...(uci.length === 5 ? { promotion: uci[4] } : {}),
  };
}

function verifyDataset(dirPath, deep = false) {
  const manifestPath = path.join(dirPath, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Missing manifest.json at ${manifestPath}`);
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const seenIds = new Set();
  let totalChecked = 0;
  const errors = [];
  const warnings = [];

  for (const shardInfo of manifest.shards) {
    const shardPath = path.join(dirPath, shardInfo.file);
    if (!fs.existsSync(shardPath)) {
      errors.push(`Missing shard file: ${shardInfo.file}`);
      continue;
    }
    const shard = JSON.parse(fs.readFileSync(shardPath, 'utf8'));
    if (shard.puzzles.length !== shardInfo.count) {
      errors.push(
        `Shard ${shardInfo.file}: manifest count (${shardInfo.count}) != actual (${shard.puzzles.length})`,
      );
    }

    for (const tuple of shard.puzzles) {
      totalChecked++;
      const [id, fen, movesStr, rating, , , themes] = tuple;
      if (seenIds.has(id)) {
        errors.push(`Duplicate puzzle id: ${id}`);
        continue;
      }
      seenIds.add(id);

      const moves = movesStr.trim().split(/\s+/);
      if (moves.length < 2 || moves.length % 2 !== 0) {
        errors.push(`${id}: expected even move count >= 2, got ${moves.length}`);
        continue;
      }

      let chess;
      try {
        chess = new Chess(fen);
      } catch (e) {
        errors.push(`${id}: invalid FEN "${fen}": ${e.message}`);
        continue;
      }

      // Apply setup move
      let setupOk = true;
      try {
        const res = chess.move(uciToMoveObj(moves[0]));
        if (!res) setupOk = false;
      } catch {
        setupOk = false;
      }
      if (!setupOk) {
        errors.push(`${id}: illegal setup move ${moves[0]}`);
        continue;
      }

      const fenAfterSetup = chess.fen();
      const playerColor = chess.turn();

      // Verify full line legality
      let lineOk = true;
      for (let i = 1; i < moves.length; i++) {
        try {
          const res = chess.move(uciToMoveObj(moves[i]));
          if (!res) {
            errors.push(`${id}: illegal move ${moves[i]} at ply ${i}`);
            lineOk = false;
            break;
          }
        } catch (e) {
          errors.push(`${id}: illegal move ${moves[i]} at ply ${i}: ${e.message}`);
          lineOk = false;
          break;
        }
      }
      if (!lineOk) continue;

      const isMateTag =
        themes.includes('mateIn1') ||
        themes.includes('mateIn2') ||
        themes.includes('mateIn3') ||
        themes.includes('mate');

      if (isMateTag && !chess.isCheckmate()) {
        errors.push(`${id}: tagged with mate (${themes.join(',')}) but final position is NOT checkmate!`);
      }
      if (themes.includes('mateIn1') && moves.length !== 2) {
        errors.push(`${id}: tagged mateIn1 but has ${moves.length} plies`);
      }
      if (themes.includes('mateIn2') && moves.length !== 4) {
        errors.push(`${id}: tagged mateIn2 but has ${moves.length} plies`);
      }
      if (themes.includes('mateIn3') && moves.length !== 6) {
        errors.push(`${id}: tagged mateIn3 but has ${moves.length} plies`);
      }

      if (deep) {
        const evalChess = new Chess(fenAfterSetup);
        if (themes.includes('mateIn2')) {
          evalChess.move(uciToMoveObj(moves[1]));
          if (!canForceMateIn(evalChess, 1, playerColor)) {
            errors.push(`${id}: mateIn2 first move ${moves[1]} does NOT force mate in 2 against all replies!`);
          }
        } else if (themes.includes('mateIn3')) {
          evalChess.move(uciToMoveObj(moves[1]));
          if (!canForceMateIn(evalChess, 2, playerColor)) {
            errors.push(`${id}: mateIn3 first move ${moves[1]} does NOT force mate in 3 against all replies!`);
          }
        } else if (!isMateTag) {
          // Check tactical soundness of non-mate puzzles
          const legalMoves = evalChess.moves({ verbose: true });
          const scored = legalMoves.map((m) => {
            evalChess.move(m);
            const uci = m.from + m.to + (m.promotion || '');
            const score = search(evalChess, 3, -Infinity, Infinity, playerColor, 1);
            evalChess.undo();
            return { uci, san: m.san, score };
          });
          scored.sort((a, b) => b.score - a.score);

          const expected = scored.find((s) => s.uci === moves[1]);
          const best = scored[0];
          const second = scored[1];

          if (!expected) {
            errors.push(`${id}: expected move ${moves[1]} not found in legal moves`);
          } else {
            if (best.score - expected.score > 120) {
              errors.push(
                `${id} (${rating}): expected ${moves[1]} (score ${expected.score}) is worse than ${best.uci}/${best.san} (score ${best.score})`,
              );
            } else if (second && best.uci === expected.uci && expected.score - second.score < 120) {
              warnings.push(
                `${id} (${rating}): close second-best move ${second.uci}/${second.san} (${second.score}) vs expected ${expected.uci} (${expected.score})`,
              );
            }
            if (expected.score < 150) {
              warnings.push(`${id} (${rating}): expected ${moves[1]} only achieves score ${expected.score}`);
            }
          }
        }
      }
    }
  }

  if (totalChecked !== manifest.totalPuzzles) {
    errors.push(`Manifest totalPuzzles (${manifest.totalPuzzles}) != actual (${totalChecked})`);
  }

  console.log(`Verified ${totalChecked} puzzles across ${manifest.shards.length} shards (deep=${deep}).`);
  if (warnings.length > 0) {
    console.log(`\nWarnings (${warnings.length}):`);
    for (const w of warnings) console.log(`  [WARN] ${w}`);
  }
  if (errors.length > 0) {
    console.error(`\nErrors (${errors.length}):`);
    for (const e of errors) console.error(`  [ERR]  ${e}`);
    process.exit(1);
  }
  console.log('All puzzles passed verification cleanly!');
}

const deep = process.argv.includes('--deep');
const dirArgIdx = process.argv.indexOf('--dir');
const dirPath =
  dirArgIdx !== -1 ? path.resolve(process.cwd(), process.argv[dirArgIdx + 1]) : path.resolve(process.cwd(), 'public/puzzles');

verifyDataset(dirPath, deep);
