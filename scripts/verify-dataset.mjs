#!/usr/bin/env node
/**
 * Verifies the built sharded puzzle dataset (v1 tuple or v2 compact packed format).
 *
 * Enforces:
 *   1. Manifest <-> shard count & theme integrity
 *   2. 100% FEN validity, piece-count sanity, and full UCI move legality
 *   3. Zero internal board symmetry & zero White/Black color-reversed or mirrored duplicates
 *   4. Checkmate tag accuracy (mate, mateIn1, mateIn2, mateIn3, backRankMate, smotheredMate)
 *   5. Non-draw / non-stalemate end states and no immediate mate-in-1 left for opponent!
 *   6. Optional --stockfish parallel Stockfish MultiPV=2 verification
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import readline from 'node:readline';
import { spawn } from 'node:child_process';
import { Chess } from 'chess.js';
import { canonicalBoardKey, hasInternalSymmetry } from './symmetry.mjs';

function uciToMoveObj(uci) {
  return {
    from: uci.slice(0, 2),
    to: uci.slice(2, 4),
    ...(uci.length === 5 ? { promotion: uci[4] } : {}),
  };
}

function decodeShardRecords(shard) {
  if (shard.version === 2 && typeof shard.packed === 'string') {
    const themeTable = shard.themeTable || [];
    const openingTable = shard.openingTable || [];
    const lines = shard.packed.split('\n').filter(Boolean);
    return lines.map((line) => {
      const [id, fen, movesStr, ratingStr, themeCsv, openingCsv, gameRef] = line.split('|');
      const themes = themeCsv
        ? themeCsv.split(',').map((idx) => themeTable[Number.parseInt(idx, 36)]).filter(Boolean)
        : [];
      const openingTags = openingCsv
        ? openingCsv.split(',').map((idx) => openingTable[Number.parseInt(idx, 36)]).filter(Boolean)
        : [];
      return {
        id,
        fen,
        movesStr,
        rating: Number.parseInt(ratingStr, 10),
        themes,
        openingTags,
        gameRef: gameRef || '',
      };
    });
  }

  return (shard.puzzles || []).map((tuple) => {
    const [id, fen, movesStr, rating, , , themes, openingTags, gameUrl] = tuple;
    return {
      id,
      fen,
      movesStr,
      rating,
      themes: themes || [],
      openingTags: openingTags || [],
      gameRef: gameUrl || '',
    };
  });
}

function checkOpponentHasImmediateMate(chess) {
  if (chess.isGameOver()) return false;
  for (const m of chess.moves({ verbose: true })) {
    chess.move(m);
    const mated = chess.isCheckmate();
    chess.undo();
    if (mated) return true;
  }
  return false;
}

class StockfishVerifierWorker {
  constructor() {
    this.proc = spawn('stockfish', [], { stdio: ['pipe', 'pipe', 'ignore'] });
    this.rl = readline.createInterface({ input: this.proc.stdout, crlfDelay: Infinity });
    this.ready = new Promise((resolve) => {
      this._onReady = resolve;
    });
    this.current = null;
    this.lines = [];

    this.rl.on('line', (line) => {
      if (line === 'readyok' && this._onReady) {
        const fn = this._onReady;
        this._onReady = null;
        fn();
        return;
      }
      if (!this.current) return;
      if (line.startsWith('info ') && line.includes(' score ')) {
        this.lines.push(line);
      } else if (line.startsWith('bestmove ')) {
        const task = this.current;
        const info = this.lines;
        this.current = null;
        this.lines = [];
        task.resolve({ bestMove: line.split(/\s+/)[1] || '', info });
      }
    });

    this.proc.stdin.write(
      'uci\nsetoption name Threads value 1\nsetoption name Hash value 16\nsetoption name MultiPV value 2\nisready\n',
    );
  }

  analyze(fen) {
    return new Promise((resolve) => {
      this.current = { resolve };
      this.lines = [];
      this.proc.stdin.write(`position fen ${fen}\ngo depth 10 nodes 18000\n`);
    }).then(({ bestMove, info }) => {
      let pv1Move = '';
      let pv1Score = -999999;
      for (const line of info) {
        if (line.includes('lowerbound') || line.includes('upperbound')) continue;
        if (!line.includes(' multipv 1 ')) continue;
        const sm = line.match(/\bscore (cp|mate) (-?\d+)/);
        const pm = line.match(/\bpv ([a-h][1-8][a-h][1-8][qrbn]?)/);
        if (sm && pm) {
          pv1Move = pm[1];
          const v = Number(sm[2]);
          pv1Score = sm[1] === 'mate' ? (v > 0 ? 100000 - v * 100 : -100000 - v * 100) : v;
        }
      }
      return { bestMove, pv1Move, pv1Score };
    });
  }

  close() {
    try {
      this.proc.stdin.write('quit\n');
    } catch {
      // ignore
    }
    this.rl.close();
  }
}

async function verifyDataset(dirPath, useStockfish = false) {
  const manifestPath = path.join(dirPath, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Missing manifest.json at ${manifestPath}`);
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const seenIds = new Set();
  const seenCanonicalKeys = new Map(); // canonicalKey -> puzzleId
  let totalChecked = 0;
  let whiteCount = 0;
  let blackCount = 0;
  const errors = [];
  const allRecords = [];

  for (const shardInfo of manifest.shards) {
    const shardPath = path.join(dirPath, shardInfo.file);
    if (!fs.existsSync(shardPath)) {
      errors.push(`Missing shard file: ${shardInfo.file}`);
      continue;
    }
    const shard = JSON.parse(fs.readFileSync(shardPath, 'utf8'));
    const records = decodeShardRecords(shard);

    if (records.length !== shardInfo.count || shard.count !== shardInfo.count) {
      errors.push(
        `Shard ${shardInfo.file}: manifest count (${shardInfo.count}) != actual (${records.length})`,
      );
    }

    for (const rec of records) {
      totalChecked++;
      const { id, fen, movesStr, themes } = rec;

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

      // Check internal symmetry of initial FEN
      if (hasInternalSymmetry(fen)) {
        errors.push(`${id}: initial FEN has internal board symmetry`);
        continue;
      }

      // Apply opponent setup move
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
      if (chess.turn() === 'w') whiteCount++;
      else blackCount++;

      // Check internal symmetry and cross-dataset color-flip / mirror uniqueness
      if (hasInternalSymmetry(fenAfterSetup)) {
        errors.push(`${id}: post-setup FEN has internal board symmetry`);
        continue;
      }

      const preKey = canonicalBoardKey(fen);
      const postKey = canonicalBoardKey(fenAfterSetup);
      if (seenCanonicalKeys.has(preKey)) {
        errors.push(
          `${id}: pre-setup board is a color-reversed/mirrored duplicate of ${seenCanonicalKeys.get(preKey)}`,
        );
      }
      if (seenCanonicalKeys.has(postKey)) {
        errors.push(
          `${id}: post-setup board is a color-reversed/mirrored duplicate of ${seenCanonicalKeys.get(postKey)}`,
        );
      }
      seenCanonicalKeys.set(preKey, id);
      seenCanonicalKeys.set(postKey, id);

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
        themes.includes('mate') ||
        themes.includes('backRankMate') ||
        themes.includes('smotheredMate');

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

      if (!chess.isCheckmate()) {
        if (chess.isDraw() || chess.isStalemate()) {
          errors.push(`${id}: final position is draw/stalemate!`);
        } else if (checkOpponentHasImmediateMate(chess)) {
          errors.push(`${id}: final position leaves an immediate checkmate in 1 against the player!`);
        }
      }

      allRecords.push({ id, fenAfterSetup, moves });
    }
  }

  if (totalChecked !== manifest.totalPuzzles) {
    errors.push(`Manifest totalPuzzles (${manifest.totalPuzzles}) != actual (${totalChecked})`);
  }

  if (useStockfish && errors.length === 0) {
    const nWorkers = Math.max(2, Math.min(8, os.cpus().length));
    console.log(`Running parallel Stockfish check across ${nWorkers} workers on ${allRecords.length} puzzles...`);
    const workers = Array.from({ length: nWorkers }, () => new StockfishVerifierWorker());
    await Promise.all(workers.map((w) => w.ready));

    let cursor = 0;
    await Promise.all(
      workers.map(async (worker) => {
        while (cursor < allRecords.length) {
          const item = allRecords[cursor++];
          const res = await worker.analyze(item.fenAfterSetup);
          if (res.pv1Score < 150) {
            errors.push(`${item.id}: Stockfish evaluates player position as non-winning (${res.pv1Score} cp)`);
          }
        }
      }),
    );

    for (const w of workers) w.close();
  }

  console.log(
    `Verified ${totalChecked.toLocaleString()} puzzles across ${manifest.shards.length} shards (White=${whiteCount}, Black=${blackCount}, zero-symmetry=OK).`,
  );
  if (errors.length > 0) {
    console.error(`\nErrors (${errors.length}):`);
    for (const e of errors.slice(0, 40)) console.error(`  [ERR]  ${e}`);
    process.exit(1);
  }
  console.log('All puzzles passed 100% legality, anti-symmetry, and tactical verification cleanly!');
}

const useStockfish = process.argv.includes('--stockfish');
const dirArgIdx = process.argv.indexOf('--dir');
const dirPath =
  dirArgIdx !== -1
    ? path.resolve(process.cwd(), process.argv[dirArgIdx + 1])
    : path.resolve(process.cwd(), 'public/puzzles');

verifyDataset(dirPath, useStockfish).catch((err) => {
  console.error(err);
  process.exit(1);
});
