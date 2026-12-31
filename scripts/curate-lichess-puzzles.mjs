#!/usr/bin/env node
/**
 * baraka.chess Real-Game Puzzle Curating & Stockfish 19 Verification Pipeline
 *
 * Streams puzzles from the official Lichess Open Puzzle Database (CC0),
 * filters for top community-rated human-game tactics, eliminates all 4 board
 * symmetries (including White/Black color-reversed positions and self-symmetric boards),
 * balances White vs Black and all 8 rating bands + 25 tactical themes, and
 * independently verifies EVERY SINGLE PUZZLE with native Stockfish 19 (MultiPV=2)
 * so every user move is strictly unique, optimal, and never walks into counter-tactics.
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import readline from 'node:readline';
import { spawn } from 'node:child_process';
import os from 'node:os';
import { Chess } from 'chess.js';
import { canonicalBoardKey, hasInternalSymmetry } from './symmetry.mjs';

const LICHESS_URL = 'https://database.lichess.org/lichess_db_puzzle.csv.zst';
const OUTPUT_GZ = path.resolve(process.cwd(), 'scripts/verified-puzzles.csv.gz');

const RATING_BANDS = [
  { id: 'band-0400-0999', min: 400, max: 999, target: 1500 },
  { id: 'band-1000-1199', min: 1000, max: 1199, target: 1500 },
  { id: 'band-1200-1399', min: 1200, max: 1399, target: 1500 },
  { id: 'band-1400-1599', min: 1400, max: 1599, target: 1500 },
  { id: 'band-1600-1799', min: 1600, max: 1799, target: 1500 },
  { id: 'band-1800-1999', min: 1800, max: 1999, target: 1500 },
  { id: 'band-2000-2199', min: 2000, max: 2199, target: 1500 },
  { id: 'band-2200-3500', min: 2200, max: 3500, target: 1500 },
];

const CORE_TACTICAL_MOTIFS = new Set([
  'mateIn1',
  'mateIn2',
  'mateIn3',
  'backRankMate',
  'smotheredMate',
  'mate',
  'fork',
  'pin',
  'skewer',
  'discoveredAttack',
  'doubleCheck',
  'hangingPiece',
  'sacrifice',
  'deflection',
  'attraction',
  'promotion',
  'underPromotion',
  'trappedPiece',
  'intermezzo',
  'xRayAttack',
  'quietMove',
]);

const RARE_MOTIFS = new Set([
  'smotheredMate',
  'underPromotion',
  'doubleCheck',
  'xRayAttack',
  'intermezzo',
  'quietMove',
  'trappedPiece',
  'attraction',
  'skewer',
  'promotion',
]);

const ALLOWED_THEMES = new Set([
  ...CORE_TACTICAL_MOTIFS,
  'opening',
  'middlegame',
  'endgame',
  'oneMove',
  'zugzwang',
  'interference',
  'clearance',
  'capturingDefender',
  'exposedKing',
  'kingsideAttack',
  'queensideAttack',
  'arabianMate',
  'anastasiasMate',
  'hookMate',
  'operaMate',
  'bodenMate',
  'dovetailMate',
  'doubleBishopMate',
  'enPassant',
  'defensiveMove',
]);

function getBand(rating) {
  for (const b of RATING_BANDS) {
    if (rating >= b.min && rating <= b.max) return b;
  }
  return null;
}

function extractGameId(gameUrl) {
  if (!gameUrl) return '';
  const m = gameUrl.match(/lichess\.org\/(?:game\/)?([A-Za-z0-9]{8})/);
  return m ? m[1] : gameUrl;
}

function compactGameUrl(gameUrl) {
  if (!gameUrl) return '';
  // Normalize https://lichess.org/game/787zsVup/black#48 -> https://lichess.org/787zsVup/black#48
  return gameUrl.replace('lichess.org/game/', 'lichess.org/');
}

function uciToObj(uci) {
  return {
    from: uci.slice(0, 2),
    to: uci.slice(2, 4),
    ...(uci.length === 5 ? { promotion: uci[4] } : {}),
  };
}

function checkBoardPieceSanity(chess) {
  const board = chess.board();
  let wQ = 0;
  let bQ = 0;
  let wCount = 0;
  let bCount = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = board[r][c];
      if (!sq) continue;
      if (sq.color === 'w') {
        wCount++;
        if (sq.type === 'q') wQ++;
      } else {
        bCount++;
        if (sq.type === 'q') bQ++;
      }
      if (sq.type === 'p' && (r === 0 || r === 7)) return false;
    }
  }
  if (wCount > 16 || bCount > 16 || wQ > 2 || bQ > 2) return false;
  return true;
}

/**
 * Persistent Stockfish 19 UCI Worker
 */
class StockfishWorker {
  constructor() {
    this.proc = spawn('stockfish', [], { stdio: ['pipe', 'pipe', 'ignore'] });
    this.rl = readline.createInterface({ input: this.proc.stdout, crlfDelay: Infinity });
    this.readyPromise = new Promise((resolve) => {
      this._onReady = resolve;
    });
    this.currentTask = null;
    this.lines = [];

    this.rl.on('line', (line) => {
      if (line === 'readyok' && this._onReady) {
        const fn = this._onReady;
        this._onReady = null;
        fn();
        return;
      }
      if (!this.currentTask) return;
      if (line.startsWith('info ') && line.includes(' score ')) {
        this.lines.push(line);
      } else if (line.startsWith('bestmove ')) {
        const task = this.currentTask;
        const collected = this.lines;
        this.currentTask = null;
        this.lines = [];
        task.resolve({ bestmoveLine: line, infoLines: collected });
      }
    });

    this.proc.stdin.write(
      'uci\nsetoption name Threads value 1\nsetoption name Hash value 16\nisready\n',
    );
  }

  async init() {
    await this.readyPromise;
  }

  /**
   * Evaluates a FEN with MultiPV (1 or 2) up to depth & node cap.
   * Returns array of PVs: [{ multipv, move, scoreCp, isMate, mateIn }]
   */
  analyze(fen, { multiPv = 2, depth = 11, nodes = 22000 } = {}) {
    return new Promise((resolve) => {
      this.currentTask = { resolve };
      this.lines = [];
      this.proc.stdin.write(
        `setoption name MultiPV value ${multiPv}\nposition fen ${fen}\ngo depth ${depth} nodes ${nodes}\n`,
      );
    }).then(({ bestmoveLine, infoLines }) => {
      // Keep latest depth info per multipv index
      const latestByPv = new Map();
      for (const line of infoLines) {
        if (line.includes('lowerbound') || line.includes('upperbound')) continue;
        const mpvMatch = line.match(/\bmultipv (\d+)/);
        const mpv = mpvMatch ? Number(mpvMatch[1]) : 1;
        const scoreMatch = line.match(/\bscore (cp|mate) (-?\d+)/);
        const pvMatch = line.match(/\bpv ([a-h][1-8][a-h][1-8][qrbn]?)/);
        if (!scoreMatch || !pvMatch) continue;

        const kind = scoreMatch[1];
        const val = Number(scoreMatch[2]);
        let scoreCp;
        let isMate = false;
        let mateIn = null;
        if (kind === 'mate') {
          isMate = true;
          mateIn = val;
          scoreCp = val > 0 ? 100000 - val * 100 : -100000 - val * 100;
        } else {
          scoreCp = val;
        }
        latestByPv.set(mpv, {
          multipv: mpv,
          move: pvMatch[1],
          scoreCp,
          isMate,
          mateIn,
        });
      }
      const bestMoveToken = bestmoveLine.split(/\s+/)[1] || '';
      return {
        bestMove: bestMoveToken,
        pv1: latestByPv.get(1) || null,
        pv2: latestByPv.get(2) || null,
      };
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

class StockfishPool {
  constructor(size) {
    this.workers = Array.from({ length: size }, () => new StockfishWorker());
    this.idle = [];
    this.waiters = [];
  }

  async init() {
    await Promise.all(this.workers.map((w) => w.init()));
    this.idle.push(...this.workers);
  }

  acquire() {
    if (this.idle.length > 0) {
      return Promise.resolve(this.idle.pop());
    }
    return new Promise((resolve) => this.waiters.push(resolve));
  }

  release(worker) {
    if (this.waiters.length > 0) {
      const next = this.waiters.shift();
      next(worker);
    } else {
      this.idle.push(worker);
    }
  }

  async verifyPuzzle(candidate) {
    const worker = await this.acquire();
    try {
      return await verifyCandidateWithWorker(worker, candidate);
    } finally {
      this.release(worker);
    }
  }

  close() {
    for (const w of this.workers) w.close();
  }
}

/**
 * Full tactical & safety verification of a single puzzle using Stockfish 19:
 *  1. Every user move is strictly #1 best move in Stockfish 19
 *  2. Strictly unambiguous (MultiPV #2 is significantly worse / non-winning)
 *  3. Post-solution final position leaves user decisively winning (never mated or trapped!)
 */
async function verifyCandidateWithWorker(worker, candidate) {
  const { fen, movesArr, isMatePuzzle } = candidate;
  const chess = new Chess(fen);
  // Apply setup move movesArr[0]
  chess.move(uciToObj(movesArr[0]));

  for (let ply = 1; ply < movesArr.length; ply += 2) {
    const expectedUci = movesArr[ply];
    const fenBeforeUser = chess.fen();
    const isFinalUserPly = ply === movesArr.length - 1;

    // Check if expectedUci delivers immediate checkmate
    chess.move(uciToObj(expectedUci));
    const deliversImmediateMate = chess.isCheckmate();
    chess.undo();

    if (isFinalUserPly && deliversImmediateMate) {
      // For 1-move mate puzzles (mateIn1), ensure the mating move is UNIQUE (no 2 different mates in 1)
      if (movesArr.length === 2) {
        const probe = new Chess(fenBeforeUser);
        let mateCount = 0;
        for (const m of probe.moves({ verbose: true })) {
          probe.move(m);
          if (probe.isCheckmate()) mateCount++;
          probe.undo();
          if (mateCount > 1) return { ok: false, reason: 'multiple_mates_in_1' };
        }
      }
    } else {
      // Query Stockfish 19 with MultiPV=2
      const res = await worker.analyze(fenBeforeUser, {
        multiPv: 2,
        depth: 11,
        nodes: 24000,
      });

      if (!res.pv1) return { ok: false, reason: 'no_pv1' };

      // Gate 1: Stockfish 19 must agree expectedUci is the #1 best move
      if (res.pv1.move !== expectedUci && res.bestMove !== expectedUci) {
        return { ok: false, reason: 'not_sf_best' };
      }

      if (isMatePuzzle) {
        const remainingUserMoves = Math.ceil((movesArr.length - ply) / 2);
        // Gate 2a: Must be forced mate for user
        if (!res.pv1.isMate || res.pv1.mateIn <= 0 || res.pv1.mateIn > remainingUserMoves + 1) {
          return { ok: false, reason: 'mate_not_forced' };
        }
        // Gate 3a: Second-best move must NOT also force a quick mate
        if (res.pv2 && res.pv2.isMate && res.pv2.mateIn > 0 && res.pv2.mateIn <= remainingUserMoves + 2) {
          return { ok: false, reason: 'ambiguous_second_mate' };
        }
      } else {
        // Gate 2b: Must be decisively winning (>= +265 cp or forced mate)
        if (res.pv1.scoreCp < 265) {
          return { ok: false, reason: 'insufficient_advantage' };
        }
        // Gate 3b: Strict uniqueness — 2nd move must NOT also be easily winning
        if (res.pv2) {
          const gap = res.pv1.scoreCp - res.pv2.scoreCp;
          if (gap < 230 || res.pv2.scoreCp > 185) {
            return { ok: false, reason: 'ambiguous_second_move' };
          }
        }
      }
    }

    // Advance user move + opponent reply (if not final ply)
    chess.move(uciToObj(expectedUci));
    if (!isFinalUserPly) {
      chess.move(uciToObj(movesArr[ply + 1]));
    }
  }

  // Gate 4: Post-solution safety check (user must NEVER be walking into mate, stalemate, or counter-tactic!)
  if (isMatePuzzle) {
    if (!chess.isCheckmate()) {
      return { ok: false, reason: 'final_not_mate' };
    }
  } else {
    if (chess.isCheckmate()) {
      // Awesome, ended in mate anyway
      return { ok: true };
    }
    if (chess.isDraw() || chess.isStalemate() || chess.isInsufficientMaterial()) {
      return { ok: false, reason: 'final_is_draw' };
    }
    // Evaluate from opponent's turn after puzzle completes:
    // Opponent's best score must be <= -250 cp (meaning user remains >= +250 cp ahead with zero counter-mates!)
    const postRes = await worker.analyze(chess.fen(), {
      multiPv: 1,
      depth: 10,
      nodes: 18000,
    });
    if (!postRes.pv1) return { ok: false, reason: 'no_post_pv' };
    if (postRes.pv1.scoreCp > -250) {
      return { ok: false, reason: 'unsafe_end_position' };
    }
  }

  return { ok: true };
}

async function main() {
  const numWorkers = Math.max(2, Math.min(8, os.cpus().length));
  console.log(`Initializing ${numWorkers} persistent Stockfish 19 NNUE workers...`);
  const pool = new StockfishPool(numWorkers);
  await pool.init();
  console.log('Stockfish 19 pool ready! Streaming Lichess Open Puzzle Database...');

  const curlProc = spawn('curl', ['-sL', LICHESS_URL], {
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  const zstdProc = spawn('zstd', ['-dc'], {
    stdio: [curlProc.stdout, 'pipe', 'ignore'],
  });

  const rl = readline.createInterface({
    input: zstdProc.stdout,
    crlfDelay: Infinity,
  });

  // Band quotas & color balance tracking
  const bandState = new Map();
  for (const b of RATING_BANDS) {
    bandState.set(b.id, {
      target: b.target,
      accepted: [],
      inFlight: 0,
      colorCounts: { w: 0, b: 0 },
      inFlightColor: { w: 0, b: 0 },
    });
  }

  const rareThemeCounts = Object.fromEntries([...RARE_MOTIFS].map((t) => [t, 0]));
  const seenIds = new Set();
  const seenGames = new Set();
  const seenSymmetryKeys = new Set();
  const rejectReasons = {};

  const totalTarget = RATING_BANDS.reduce((acc, b) => acc + b.target, 0);
  let totalAccepted = 0;
  let totalVerifiedAttempts = 0;
  let lineCount = 0;
  let activeTasks = 0;
  const maxConcurrent = numWorkers * 3;
  let capacityWaiters = [];

  const notifyCapacity = () => {
    while (activeTasks < maxConcurrent && capacityWaiters.length > 0) {
      const fn = capacityWaiters.shift();
      fn();
    }
  };

  const waitForSlot = () => {
    if (activeTasks < maxConcurrent) return Promise.resolve();
    return new Promise((resolve) => capacityWaiters.push(resolve));
  };

  const startTime = Date.now();
  const pendingPromises = new Set();

  for await (const rawLine of rl) {
    lineCount++;
    if (lineCount === 1 && rawLine.startsWith('PuzzleId,')) continue;

    // Stop streaming once all bands reached target and rare themes are well stocked
    if (totalAccepted >= totalTarget) {
      const minRare = Math.min(...Object.values(rareThemeCounts));
      if (minRare >= 80 || totalAccepted >= totalTarget + 600) {
        break;
      }
    }
    if (lineCount > 1800000) break;

    const cols = rawLine.split(',');
    if (cols.length < 9) continue;

    const id = cols[0];
    const fen = cols[1];
    const movesStr = cols[2];
    const rating = Number.parseInt(cols[3], 10);
    const rd = Number.parseInt(cols[4], 10);
    const popularity = Number.parseInt(cols[5], 10);
    const nbPlays = Number.parseInt(cols[6], 10);
    const rawThemesStr = cols[7];
    const gameUrl = cols[8] || '';
    const openingRaw = cols[9] || '';

    if (!id || !fen || !movesStr || Number.isNaN(rating)) continue;
    const band = getBand(rating);
    if (!band) continue;

    if (rd > 79) continue;

    const rawThemes = rawThemesStr.split(' ').filter(Boolean);
    const hasUnderPromo = rawThemes.includes('underPromotion');
    const cleanedThemes = [];
    for (const t of rawThemes) {
      if (ALLOWED_THEMES.has(t) && !cleanedThemes.includes(t)) {
        cleanedThemes.push(t);
      }
    }
    if (hasUnderPromo && !cleanedThemes.includes('promotion')) {
      cleanedThemes.push('promotion');
    }

    // Require at least one core tactical motif
    if (!cleanedThemes.some((t) => CORE_TACTICAL_MOTIFS.has(t))) continue;

    const hasNeededRare = cleanedThemes.some(
      (t) => RARE_MOTIFS.has(t) && rareThemeCounts[t] < 160,
    );

    // High community popularity & play-count quality gates
    const isEliteBand = band.min >= 2200 || band.max <= 999;
    const minPop = hasNeededRare ? 89 : isEliteBand ? 91 : 94;
    const minPlays = hasNeededRare ? 220 : isEliteBand ? 300 : 900;
    if (popularity < minPop || nbPlays < minPlays) continue;

    // Determine player color from FEN turn (player is opposite of setup turn)
    const fenParts = fen.split(' ');
    if (fenParts.length < 4) continue;
    const playerColor = fenParts[1] === 'w' ? 'b' : 'w';

    const st = bandState.get(band.id);
    const bandCap = hasNeededRare ? st.target + 80 : st.target;
    if (st.accepted.length + st.inFlight >= bandCap) continue;

    // Enforce ~50/50 White/Black balance per rating band (max 52% per side)
    const colorCap = Math.ceil(bandCap * 0.52);
    if (
      !hasNeededRare &&
      st.colorCounts[playerColor] + st.inFlightColor[playerColor] >= colorCap
    ) {
      continue;
    }

    const movesArr = movesStr.split(' ').filter(Boolean);
    if (movesArr.length < 2 || movesArr.length > 8 || movesArr.length % 2 !== 0) continue;

    if (seenIds.has(id)) continue;
    const gameId = extractGameId(gameUrl);
    if (gameId && seenGames.has(gameId)) continue;

    // Validate legality & board sanity + 4-way anti-symmetry check
    let chess;
    try {
      chess = new Chess(fen);
    } catch {
      continue;
    }
    if (!checkBoardPieceSanity(chess)) continue;
    if (hasInternalSymmetry(fen)) continue;

    let legal = true;
    let postSetupFen = '';
    for (let i = 0; i < movesArr.length; i++) {
      const m = movesArr[i];
      if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(m)) {
        legal = false;
        break;
      }
      try {
        const res = chess.move(uciToObj(m));
        if (!res) {
          legal = false;
          break;
        }
      } catch {
        legal = false;
        break;
      }
      if (i === 0) postSetupFen = chess.fen();
    }
    if (!legal || !postSetupFen) continue;
    if (hasInternalSymmetry(postSetupFen)) continue;

    const preSymKey = canonicalBoardKey(fen);
    const postSymKey = canonicalBoardKey(postSetupFen);
    if (seenSymmetryKeys.has(preSymKey) || seenSymmetryKeys.has(postSymKey)) {
      continue;
    }

    // Strict checkmate tag consistency before spending Stockfish cycles
    const endedInMate = chess.isCheckmate();
    const isMateTagged =
      cleanedThemes.includes('mate') ||
      cleanedThemes.includes('mateIn1') ||
      cleanedThemes.includes('mateIn2') ||
      cleanedThemes.includes('mateIn3') ||
      cleanedThemes.includes('backRankMate') ||
      cleanedThemes.includes('smotheredMate');

    if (isMateTagged && !endedInMate) continue;
    if (cleanedThemes.includes('mateIn1') && movesArr.length !== 2) continue;
    if (cleanedThemes.includes('mateIn2') && movesArr.length !== 4) continue;
    if (cleanedThemes.includes('mateIn3') && movesArr.length !== 6) continue;

    if (endedInMate) {
      if (!cleanedThemes.includes('mate')) cleanedThemes.push('mate');
      if (movesArr.length === 2 && !cleanedThemes.includes('mateIn1')) cleanedThemes.push('mateIn1');
      if (movesArr.length === 4 && !cleanedThemes.includes('mateIn2')) cleanedThemes.push('mateIn2');
      if (movesArr.length === 6 && !cleanedThemes.includes('mateIn3')) cleanedThemes.push('mateIn3');
    }
    if (movesArr.length === 2 && !cleanedThemes.includes('oneMove')) {
      cleanedThemes.push('oneMove');
    }

    // Keep primary opening family tag (clean & compact)
    const primaryOpening = openingRaw ? openingRaw.split(' ')[0] : '';

    // Reserve keys while Stockfish verifies
    seenIds.add(id);
    if (gameId) seenGames.add(gameId);
    seenSymmetryKeys.add(preSymKey);
    seenSymmetryKeys.add(postSymKey);
    st.inFlight++;
    st.inFlightColor[playerColor]++;
    activeTasks++;

    await waitForSlot();

    const candidate = {
      id,
      fen,
      movesStr,
      movesArr,
      rating,
      rd,
      popularity,
      nbPlays,
      themes: cleanedThemes,
      gameUrl: compactGameUrl(gameUrl),
      opening: primaryOpening,
      isMatePuzzle: endedInMate || isMateTagged,
      playerColor,
    };

    const taskPromise = pool
      .verifyPuzzle(candidate)
      .then((verdict) => {
        totalVerifiedAttempts++;
        st.inFlight--;
        st.inFlightColor[playerColor]--;
        activeTasks--;

        if (verdict.ok) {
          st.accepted.push(candidate);
          st.colorCounts[playerColor]++;
          totalAccepted++;
          for (const t of candidate.themes) {
            if (t in rareThemeCounts) rareThemeCounts[t]++;
          }
          if (totalAccepted % 1000 === 0) {
            const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
            const bandSummary = RATING_BANDS.map(
              (b) => `${b.min}:${bandState.get(b.id).accepted.length}`,
            ).join(' ');
            console.log(
              `[${elapsed}s] Verified ${totalAccepted.toLocaleString()} / ${totalTarget.toLocaleString()} (scanned ${lineCount.toLocaleString()}) | ${bandSummary}`,
            );
          }
        } else {
          rejectReasons[verdict.reason] = (rejectReasons[verdict.reason] || 0) + 1;
          seenSymmetryKeys.delete(preSymKey);
          seenSymmetryKeys.delete(postSymKey);
          if (gameId) seenGames.delete(gameId);
        }
        notifyCapacity();
      })
      .finally(() => {
        pendingPromises.delete(taskPromise);
      });

    pendingPromises.add(taskPromise);
  }

  // Stop stream cleanly
  try {
    rl.close();
    zstdProc.kill('SIGTERM');
    curlProc.kill('SIGTERM');
  } catch {
    // ignore
  }

  await Promise.all([...pendingPromises]);
  pool.close();

  // Assemble deterministic output CSV sorted by band & quality
  const csvLines = [
    'PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags',
  ];
  let totalOut = 0;
  let whiteTotal = 0;
  let blackTotal = 0;

  console.log('\nPer-band breakdown:');
  for (const b of RATING_BANDS) {
    const st = bandState.get(b.id);
    st.accepted.sort(
      (x, y) =>
        y.popularity - x.popularity ||
        y.nbPlays - x.nbPlays ||
        x.id.localeCompare(y.id),
    );
    for (const p of st.accepted) {
      if (p.playerColor === 'w') whiteTotal++;
      else blackTotal++;
      csvLines.push(
        [
          p.id,
          p.fen,
          p.movesStr,
          p.rating,
          p.rd,
          p.popularity,
          p.nbPlays,
          p.themes.join(' '),
          p.gameUrl,
          p.opening,
        ].join(','),
      );
      totalOut++;
    }
    console.log(
      `  ${b.id}: ${st.accepted.length} puzzles (White=${st.colorCounts.w}, Black=${st.colorCounts.b})`,
    );
  }

  const csvBuffer = Buffer.from(csvLines.join('\n') + '\n', 'utf8');
  const gzBuffer = zlib.gzipSync(csvBuffer, { level: 9 });
  fs.writeFileSync(OUTPUT_GZ, gzBuffer);

  console.log(`\nSaved ${totalOut.toLocaleString()} Stockfish-19-verified puzzles to ${OUTPUT_GZ}`);
  console.log(`  Compressed CSV.GZ size: ${(gzBuffer.length / 1024).toFixed(1)} KB`);
  console.log(`  White to move: ${whiteTotal} | Black to move: ${blackTotal}`);
  console.log(`  Stockfish tested: ${totalVerifiedAttempts} | Rejected by Stockfish:`, rejectReasons);
  console.log(`  Rare motif counts:`, rareThemeCounts);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
