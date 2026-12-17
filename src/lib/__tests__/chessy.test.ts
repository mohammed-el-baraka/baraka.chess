import { afterEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { Chess } from 'chess.js';
import {
  computeSolutionTimeline,
  getLegalDests,
  getPlayerColorFromPuzzle,
  isPromotionMove,
  validatePlayerMove,
} from '../chessEngine';
import { calculateRatingUpdate } from '../rating';
import {
  createInitialProgress,
  exportProgressJson,
  getWeakestThemes,
  recordPuzzleOutcome,
  validateImportedProgress,
} from '../storage';
import { PuzzleRepository } from '../puzzleLoader';
import type { Puzzle, PuzzleManifest } from '../../types/puzzle';

const SAMPLE_MATE_IN_2: Puzzle = {
  id: 'test-opera',
  fen: '4kb1r/p2B1ppp/4qn2/4p1B1/4P3/1Q6/PPP2PPP/2KR4 b k - 0 17',
  moves: ['f6d7', 'b3b8', 'd7b8', 'd1d8'],
  rating: 1340,
  rd: 75,
  popularity: 99,
  themes: ['mate', 'mateIn2', 'sacrifice', 'pin'],
  openingTags: ['Philidor_Defense'],
};

const SAMPLE_UNDERPROMOTION: Puzzle = {
  id: 'test-underpromo',
  fen: '8/4P2k/3q2pp/8/8/8/5PPP/6K1 b - - 0 1',
  moves: ['h7g7', 'e7e8n', 'g7f8', 'e8d6'],
  rating: 2120,
  rd: 75,
  popularity: 100,
  themes: ['promotion', 'fork', 'endgame'],
  openingTags: [],
};

describe('chessEngine', () => {
  it('determines player color as opposite of initial FEN turn (after opponent setup move)', () => {
    expect(getPlayerColorFromPuzzle(SAMPLE_MATE_IN_2)).toBe('white');
    const blackPuzzle: Puzzle = {
      ...SAMPLE_MATE_IN_2,
      fen: '2r3k1/5ppp/4p3/8/8/4P3/5PPP/1R4K1 w - - 0 1',
      moves: ['b1b7', 'c8c1'],
    };
    expect(getPlayerColorFromPuzzle(blackPuzzle)).toBe('black');
  });

  it('computes accurate solution timeline with SAN and checkmate flags', () => {
    const timeline = computeSolutionTimeline(SAMPLE_MATE_IN_2);
    expect(timeline).toHaveLength(5); // ply 0 + 4 moves
    expect(timeline[1].san).toBe('Nxd7');
    expect(timeline[2].san).toBe('Qb8+');
    expect(timeline[2].isCheck).toBe(true);
    expect(timeline[3].san).toBe('Nxb8');
    expect(timeline[4].san).toBe('Rd8#');
    expect(timeline[4].isCheckmate).toBe(true);
  });

  it('validates exact solution moves, rejects legal wrong moves, and accepts alternate checkmates', () => {
    const timeline = computeSolutionTimeline(SAMPLE_MATE_IN_2);
    const afterSetupFen = timeline[1].fen;

    const correct = validatePlayerMove(afterSetupFen, 'b3', 'b8', 'b3b8');
    expect(correct.legal).toBe(true);
    expect(correct.correct).toBe(true);
    expect(correct.san).toBe('Qb8+');

    const wrongLegal = validatePlayerMove(afterSetupFen, 'b3', 'e6', 'b3b8');
    expect(wrongLegal.legal).toBe(true);
    expect(wrongLegal.correct).toBe(false);

    // Alternate immediate checkmate: e7e8r# is accepted even when expected is e7e8q#
    const promoMateFen = '7k/4Pppp/8/8/8/8/5PPP/6K1 w - - 1 2';
    const altMate = validatePlayerMove(promoMateFen, 'e7', 'e8', 'e7e8q', 'r');
    expect(altMate.legal).toBe(true);
    expect(altMate.correct).toBe(true);
    expect(altMate.isAlternateMate).toBe(true);
    expect(altMate.isCheckmate).toBe(true);
  });

  it('detects pawn promotion and validates underpromotion solution moves', () => {
    const timeline = computeSolutionTimeline(SAMPLE_UNDERPROMOTION);
    const chess = new Chess(timeline[1].fen);
    expect(isPromotionMove(chess, 'e7', 'e8')).toBe(true);
    expect(isPromotionMove(chess, 'g2', 'g3')).toBe(false);

    const dests = getLegalDests(chess);
    expect(dests.get('e7')).toContain('e8');

    const knightPromo = validatePlayerMove(timeline[1].fen, 'e7', 'e8', 'e7e8n', 'n');
    expect(knightPromo.correct).toBe(true);
    expect(knightPromo.isPromotion).toBe(true);

    const wrongQueenPromo = validatePlayerMove(timeline[1].fen, 'e7', 'e8', 'e7e8n', 'q');
    expect(wrongQueenPromo.legal).toBe(true);
    expect(wrongQueenPromo.correct).toBe(false);
  });
});

describe('rating calculator', () => {
  it('increases rating on solve and decreases on failure with bounded RD decay', () => {
    const win = calculateRatingUpdate(1200, 180, 1400, true);
    expect(win.delta).toBeGreaterThan(15);
    expect(win.newRating).toBe(1200 + win.delta);
    expect(win.newRd).toBeLessThan(180);

    const loss = calculateRatingUpdate(1200, 180, 1000, false);
    expect(loss.delta).toBeLessThan(-15);
    expect(loss.newRating).toBe(1200 + loss.delta);
  });
});

describe('storage & mistake queue', () => {
  it('tracks streak, theme stats, mistake queue addition and clean removal', () => {
    const init = createInitialProgress();

    // Miss puzzle -> adds to mistake queue & lowers rating
    const missed = recordPuzzleOutcome(init, SAMPLE_MATE_IN_2, {
      solved: false,
      affectsRating: true,
      firstTryClean: false,
      fromMistakeMode: false,
    });
    expect(missed.ratingDelta).toBeLessThan(0);
    expect(missed.next.streak).toBe(0);
    expect(missed.next.mistakeQueue).toHaveLength(1);
    expect(missed.next.mistakeQueue[0].puzzleId).toBe(SAMPLE_MATE_IN_2.id);
    expect(missed.next.themeStats.mateIn2).toEqual({ solved: 0, failed: 1 });

    const weakest = getWeakestThemes(missed.next);
    expect(weakest.some((w) => w.theme === 'mateIn2' && w.accuracy === 0)).toBe(true);

    // Solve cleanly in mistake review mode -> clears from queue, increments streak
    const mastered = recordPuzzleOutcome(missed.next, SAMPLE_MATE_IN_2, {
      solved: true,
      affectsRating: false,
      firstTryClean: true,
      fromMistakeMode: true,
    });
    expect(mastered.ratingDelta).toBe(0);
    expect(mastered.next.mistakeQueue).toHaveLength(0);
    expect(mastered.next.streak).toBe(1);
    expect(mastered.next.themeStats.mateIn2).toEqual({ solved: 1, failed: 1 });
  });

  it('round-trips JSON export and import validation safely', () => {
    const init = createInitialProgress();
    const { next } = recordPuzzleOutcome(init, SAMPLE_MATE_IN_2, {
      solved: true,
      affectsRating: true,
      firstTryClean: true,
      fromMistakeMode: false,
    });

    const exported = exportProgressJson(next);
    const parsedExport = JSON.parse(exported);
    expect(parsedExport.app).toBe('baraka.chess');
    const imported = validateImportedProgress(parsedExport);
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      expect(imported.data.rating).toBe(next.rating);
      expect(imported.data.totalSolved).toBe(1);
      expect(imported.data.settings.boardTheme).toBe('amethyst');
      expect(imported.data.solvedIds[SAMPLE_MATE_IN_2.id]?.firstTry).toBe(true);
    }

    const bad = validateImportedProgress('not-an-object');
    expect(bad.ok).toBe(false);
  });
});

describe('sharded dataset manifest & dynamic loader', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function mockLocalShardFetch() {
    const puzzlesDir = path.resolve(process.cwd(), 'public/puzzles');
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL) => {
        const url = String(input);
        const fileName = url.split('/').pop()!;
        const filePath = path.join(puzzlesDir, fileName);
        if (!fs.existsSync(filePath)) {
          return { ok: false, status: 404, json: async () => ({}) } as Response;
        }
        const json = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        return { ok: true, status: 200, json: async () => json } as Response;
      }),
    );
  }

  it('filters matching shards by rating range and tactical theme', () => {
    const manifestPath = path.resolve(process.cwd(), 'public/puzzles/manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as PuzzleManifest;
    expect(manifest.totalPuzzles).toBe(120);
    expect(manifest.shards.length).toBe(8);

    const repo = new PuzzleRepository('./puzzles');
    const highEndMateShards = repo.getMatchingShards(manifest, {
      themes: ['mateIn3'],
      minRating: 1800,
      maxRating: 2400,
      unseenOnly: false,
    });
    expect(highEndMateShards.length).toBeGreaterThan(0);
    for (const s of highEndMateShards) {
      expect(s.maxRating).toBeGreaterThanOrEqual(1800);
      expect(s.themes.mateIn3).toBeGreaterThan(0);
    }
  });

  it('loads only needed rating-band shards dynamically for adaptive, filtered, and mistake lookup', async () => {
    mockLocalShardFetch();
    const repo = new PuzzleRepository('./puzzles');

    // Adaptive pick around 1250 should load the 1200-1399 band on demand (not all 8!)
    const adaptive = await repo.pickAdaptivePuzzle(1250, new Set());
    expect(adaptive).not.toBeNull();
    expect(adaptive!.rating).toBeGreaterThanOrEqual(1000);
    expect(adaptive!.rating).toBeLessThanOrEqual(1599);
    expect(repo.getLoadedShardIds().length).toBeLessThanOrEqual(2);

    // Theme + rating filtered pick (Smothered Mate in 1200-2000)
    const filtered = await repo.pickFilteredPuzzle(
      { themes: ['smotheredMate'], minRating: 1200, maxRating: 2000, unseenOnly: false },
      new Set(),
    );
    expect(filtered.puzzle).not.toBeNull();
    expect(filtered.puzzle!.themes).toContain('smotheredMate');
    expect(filtered.totalMatching).toBeGreaterThanOrEqual(2);

    // Targeted puzzle lookup by ID + rating hint (e.g. a 2200+ master puzzle)
    const master = await repo.getPuzzleById('ch0097', 2340);
    expect(master).not.toBeNull();
    expect(master!.id).toBe('ch0097');
    expect(master!.rating).toBeGreaterThanOrEqual(2200);
  });

  it('validates multi-move opponent auto-reply progression end-to-end across a Mate in 3 puzzle', async () => {
    mockLocalShardFetch();
    const repo = new PuzzleRepository('./puzzles');
    const { puzzle } = await repo.pickFilteredPuzzle(
      { themes: ['mateIn3'], minRating: 1800, maxRating: 2400, unseenOnly: false },
      new Set(),
    );
    expect(puzzle).not.toBeNull();
    const timeline = computeSolutionTimeline(puzzle!);
    expect(timeline.length).toBe(7); // ply 0 + 6 half-moves

    // Simulate player moves at plies 1, 3, 5 and verify final position is checkmate
    for (let ply = 1; ply < puzzle!.moves.length; ply += 2) {
      const expected = puzzle!.moves[ply];
      const res = validatePlayerMove(
        timeline[ply].fen,
        expected.slice(0, 2),
        expected.slice(2, 4),
        expected,
        expected.length === 5 ? (expected[4] as 'q' | 'r' | 'b' | 'n') : undefined,
      );
      expect(res.legal).toBe(true);
      expect(res.correct).toBe(true);
      if (ply === puzzle!.moves.length - 1) {
        expect(res.isCheckmate).toBe(true);
      }
    }
  });
});
