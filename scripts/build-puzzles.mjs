#!/usr/bin/env node
/**
 * baraka.chess Puzzle Dataset Pipeline (Lichess CSV -> Sharded Static JSON)
 *
 * Streams Lichess puzzle CSV files (plain .csv or compressed .csv.zst via zstd),
 * filters by rating/popularity/plays/themes, optionally validates every move
 * with chess.js, and outputs lightweight rating-band JSON shards + manifest.json
 * ready for static hosting on GitHub Pages or a CDN.
 *
 * Usage:
 *   node scripts/build-puzzles.mjs --input lichess_db_puzzle.csv --output public/puzzles
 *   node scripts/build-puzzles.mjs --input lichess_db_puzzle.csv.zst --output public/puzzles \
 *     --min-popularity 88 --min-plays 300 --max-per-band 3000 --max-per-shard 1000
 */

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { spawn } from 'node:child_process';
import { Chess } from 'chess.js';

export const RATING_BANDS = [
  { id: 'band-0400-0999', min: 400, max: 999 },
  { id: 'band-1000-1199', min: 1000, max: 1199 },
  { id: 'band-1200-1399', min: 1200, max: 1399 },
  { id: 'band-1400-1599', min: 1400, max: 1599 },
  { id: 'band-1600-1799', min: 1600, max: 1799 },
  { id: 'band-1800-1999', min: 1800, max: 1999 },
  { id: 'band-2000-2199', min: 2000, max: 2199 },
  { id: 'band-2200-3500', min: 2200, max: 3500 },
];

function parseArgs(argv) {
  const args = {
    input: 'scripts/sample-puzzles.csv',
    output: 'public/puzzles',
    source: 'baraka.chess Starter Dataset',
    minPopularity: -100,
    minPlays: 0,
    minRating: 400,
    maxRating: 3500,
    maxPerBand: Infinity,
    maxPerShard: 1500,
    themes: null,
    validate: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    const next = () => argv[++i];
    switch (flag) {
      case '-h':
      case '--help':
        args.help = true;
        break;
      case '-i':
      case '--input':
        args.input = next();
        break;
      case '-o':
      case '--output':
        args.output = next();
        break;
      case '--source':
        args.source = next();
        break;
      case '--min-popularity':
        args.minPopularity = Number(next());
        break;
      case '--min-plays':
        args.minPlays = Number(next());
        break;
      case '--min-rating':
        args.minRating = Number(next());
        break;
      case '--max-rating':
        args.maxRating = Number(next());
        break;
      case '--max-per-band':
        args.maxPerBand = Number(next());
        break;
      case '--max-per-shard':
        args.maxPerShard = Math.max(1, Number(next()));
        break;
      case '--themes':
        args.themes = new Set(
          next()
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
        );
        break;
      case '--validate':
        args.validate = true;
        break;
      default:
        throw new Error(`Unknown argument: ${flag}. Run with --help for usage.`);
    }
  }
  return args;
}

function printHelp() {
  console.log(`
baraka.chess Puzzle Sharding Pipeline

Options:
  -i, --input <path>         Input Lichess CSV or .csv.zst file (default: scripts/sample-puzzles.csv)
  -o, --output <dir>         Output directory for shards & manifest (default: public/puzzles)
      --source <label>       Dataset label written into manifest.json
      --min-popularity <n>   Minimum Lichess popularity score (-100..100, default: -100)
      --min-plays <n>        Minimum NbPlays count (default: 0)
      --min-rating <n>       Minimum puzzle rating (default: 400)
      --max-rating <n>       Maximum puzzle rating (default: 3500)
      --max-per-band <n>     Cap puzzles kept per rating band, keeping highest popularity/plays
      --max-per-shard <n>    Max puzzles per JSON chunk file (default: 1500)
      --themes <a,b,c>       Only keep puzzles matching at least one of these themes
      --validate             Validate every FEN & UCI move line using chess.js
  -h, --help                 Show this help message
`);
}

/**
 * Parses a single CSV line handling optional quoted fields.
 */
function parseCsvLine(line) {
  const fields = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current);
  return fields;
}

/**
 * Validates that a puzzle FEN and UCI move list are 100% legal in chess.js
 * and follow the Lichess convention (even move count >= 2).
 */
export function validatePuzzleLegality(fen, movesStr) {
  const moves = movesStr.trim().split(/\s+/).filter(Boolean);
  if (moves.length < 2 || moves.length % 2 !== 0) {
    return { ok: false, reason: `Expected even move count >= 2, got ${moves.length}` };
  }

  let chess;
  try {
    chess = new Chess(fen);
  } catch (err) {
    return { ok: false, reason: `Invalid FEN: ${err.message}` };
  }

  for (let idx = 0; idx < moves.length; idx++) {
    const uci = moves[idx];
    if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) {
      return { ok: false, reason: `Invalid UCI format "${uci}" at ply ${idx}` };
    }
    const moveObj = {
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      ...(uci.length === 5 ? { promotion: uci[4] } : {}),
    };
    try {
      const applied = chess.move(moveObj);
      if (!applied) {
        return { ok: false, reason: `Illegal move "${uci}" at ply ${idx}` };
      }
    } catch (err) {
      return { ok: false, reason: `Illegal move "${uci}" at ply ${idx}: ${err.message}` };
    }
  }

  return { ok: true };
}

function getBandForRating(rating) {
  for (const band of RATING_BANDS) {
    if (rating >= band.min && rating <= band.max) {
      return band;
    }
  }
  if (rating < RATING_BANDS[0].min) return RATING_BANDS[0];
  return RATING_BANDS[RATING_BANDS.length - 1];
}

function openInputStream(inputPath) {
  if (!fs.existsSync(inputPath)) {
    throw new Error(`Input file not found: ${inputPath}`);
  }

  if (inputPath.endsWith('.zst')) {
    const proc = spawn('zstd', ['-dc', inputPath], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    proc.on('error', (err) => {
      console.error(
        `Failed to spawn "zstd" to decompress ${inputPath}. Install zstd (e.g. "brew install zstd") or decompress the CSV first.`,
      );
      throw err;
    });
    proc.stderr.on('data', (chunk) => {
      const msg = chunk.toString().trim();
      if (msg) console.error(`[zstd] ${msg}`);
    });
    return { stream: proc.stdout, proc };
  }

  return { stream: fs.createReadStream(inputPath, { encoding: 'utf8' }), proc: null };
}

/**
 * Maintains a top-K priority bucket by quality score (popularity, then plays)
 * when --max-per-band is finite so huge Lichess CSVs stay memory-bounded.
 */
function createBandBucket(maxPerBand) {
  const items = [];
  const cap = Number.isFinite(maxPerBand) ? maxPerBand : Infinity;

  return {
    add(record) {
      if (items.length < cap) {
        items.push(record);
        return;
      }
      // Periodically prune if buffer exceeds 2x cap
      items.push(record);
      if (items.length >= cap * 2) {
        items.sort((a, b) => b.score - a.score);
        items.length = cap;
      }
    },
    finalize() {
      if (items.length > cap) {
        items.sort((a, b) => b.score - a.score);
        items.length = cap;
      }
      // Deterministic sort: popularity desc, then id asc for stable git diffs
      items.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
      return items;
    },
  };
}

async function run() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    process.exit(0);
  }

  const inputPath = path.resolve(process.cwd(), args.input);
  const outputDir = path.resolve(process.cwd(), args.output);

  console.log(`Reading puzzles from: ${inputPath}`);
  console.log(`Output directory:     ${outputDir}`);

  const { stream } = openInputStream(inputPath);
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

  const buckets = new Map();
  for (const band of RATING_BANDS) {
    buckets.set(band.id, createBandBucket(args.maxPerBand));
  }

  const seenIds = new Set();
  let lineNum = 0;
  let kept = 0;
  let skippedInvalid = 0;
  let skippedFiltered = 0;
  let headerMap = null;

  for await (const rawLine of rl) {
    lineNum++;
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    const cols = parseCsvLine(line);

    // Detect optional Lichess CSV header
    if (lineNum === 1 && cols[0] === 'PuzzleId') {
      headerMap = Object.fromEntries(cols.map((name, i) => [name.trim(), i]));
      continue;
    }

    const idx = (name, fallback) => (headerMap && name in headerMap ? headerMap[name] : fallback);

    const id = (cols[idx('PuzzleId', 0)] || '').trim();
    const fen = (cols[idx('FEN', 1)] || '').trim();
    const moves = (cols[idx('Moves', 2)] || '').trim();
    const rating = Number.parseInt(cols[idx('Rating', 3)], 10);
    const rd = Number.parseInt(cols[idx('RatingDeviation', 4)] || '75', 10);
    const popularity = Number.parseInt(cols[idx('Popularity', 5)] || '90', 10);
    const nbPlays = Number.parseInt(cols[idx('NbPlays', 6)] || '100', 10);
    const themesRaw = (cols[idx('Themes', 7)] || '').trim();
    const gameUrl = (cols[idx('GameUrl', 8)] || '').trim();
    const openingRaw = (cols[idx('OpeningTags', 9)] || '').trim();

    if (!id || !fen || !moves || Number.isNaN(rating)) {
      skippedInvalid++;
      continue;
    }
    if (seenIds.has(id)) continue;

    if (
      rating < args.minRating ||
      rating > args.maxRating ||
      popularity < args.minPopularity ||
      nbPlays < args.minPlays
    ) {
      skippedFiltered++;
      continue;
    }

    const themes = themesRaw ? themesRaw.split(/\s+/).filter(Boolean) : [];
    if (args.themes && !themes.some((t) => args.themes.has(t))) {
      skippedFiltered++;
      continue;
    }

    if (args.validate) {
      const check = validatePuzzleLegality(fen, moves);
      if (!check.ok) {
        console.warn(`[line ${lineNum}] Invalid puzzle "${id}": ${check.reason}`);
        skippedInvalid++;
        continue;
      }
    }

    const openingTags = openingRaw ? openingRaw.split(/\s+/).filter(Boolean) : [];
    seenIds.add(id);

    const band = getBandForRating(rating);
    const score = popularity * 10000 + Math.min(nbPlays, 9999);

    buckets.get(band.id).add({
      id,
      fen,
      moves,
      rating,
      rd: Number.isNaN(rd) ? 75 : rd,
      popularity: Number.isNaN(popularity) ? 90 : popularity,
      nbPlays: Number.isNaN(nbPlays) ? 100 : nbPlays,
      themes,
      gameUrl,
      openingTags,
      score,
    });
    kept++;

    if (lineNum % 250000 === 0) {
      console.log(`Processed ${lineNum.toLocaleString()} lines (${kept.toLocaleString()} matched)...`);
    }
  }

  // Clean existing shard JSON files in outputDir
  fs.mkdirSync(outputDir, { recursive: true });
  for (const existing of fs.readdirSync(outputDir)) {
    if (existing.endsWith('.json')) {
      fs.unlinkSync(path.join(outputDir, existing));
    }
  }

  const manifestShards = [];
  const globalThemeCounts = {};
  let totalWritten = 0;
  let actualMinRating = Infinity;
  let actualMaxRating = -Infinity;

  for (const band of RATING_BANDS) {
    const puzzles = buckets.get(band.id).finalize();
    if (puzzles.length === 0) continue;

    const totalChunks = Math.ceil(puzzles.length / args.maxPerShard);

    for (let chunkIdx = 0; chunkIdx < totalChunks; chunkIdx++) {
      const slice = puzzles.slice(chunkIdx * args.maxPerShard, (chunkIdx + 1) * args.maxPerShard);
      const shardId =
        totalChunks === 1
          ? band.id
          : `${band.id}-${String(chunkIdx + 1).padStart(3, '0')}`;
      const fileName = `${shardId}.json`;

      const shardThemeCounts = {};
      let chunkMin = Infinity;
      let chunkMax = -Infinity;

      // Compact tuple encoding to keep static JSON lightweight
      const tuples = slice.map((p) => {
        if (p.rating < chunkMin) chunkMin = p.rating;
        if (p.rating > chunkMax) chunkMax = p.rating;
        if (p.rating < actualMinRating) actualMinRating = p.rating;
        if (p.rating > actualMaxRating) actualMaxRating = p.rating;

        for (const theme of p.themes) {
          shardThemeCounts[theme] = (shardThemeCounts[theme] || 0) + 1;
          globalThemeCounts[theme] = (globalThemeCounts[theme] || 0) + 1;
        }

        // [id, fen, moves, rating, rd, popularity, themes, openingTags, gameUrl?]
        const tuple = [
          p.id,
          p.fen,
          p.moves,
          p.rating,
          p.rd,
          p.popularity,
          p.themes,
          p.openingTags,
        ];
        if (p.gameUrl) tuple.push(p.gameUrl);
        return tuple;
      });

      const shardPayload = {
        version: 1,
        id: shardId,
        bandMin: band.min,
        bandMax: band.max,
        minRating: chunkMin,
        maxRating: chunkMax,
        count: tuples.length,
        fields: ['id', 'fen', 'moves', 'rating', 'rd', 'popularity', 'themes', 'openingTags', 'gameUrl'],
        puzzles: tuples,
      };

      fs.writeFileSync(path.join(outputDir, fileName), JSON.stringify(shardPayload));

      manifestShards.push({
        id: shardId,
        file: fileName,
        bandMin: band.min,
        bandMax: band.max,
        minRating: chunkMin,
        maxRating: chunkMax,
        count: tuples.length,
        themes: shardThemeCounts,
      });

      totalWritten += tuples.length;
    }
  }

  const sortedThemes = Object.fromEntries(
    Object.entries(globalThemeCounts).sort((a, b) => b[1] - a[1]),
  );

  const manifest = {
    version: 1,
    generatedAt: new Date().toISOString(),
    source: args.source,
    totalPuzzles: totalWritten,
    ratingMin: Number.isFinite(actualMinRating) ? actualMinRating : 0,
    ratingMax: Number.isFinite(actualMaxRating) ? actualMaxRating : 0,
    themes: sortedThemes,
    shards: manifestShards,
  };

  fs.writeFileSync(
    path.join(outputDir, 'manifest.json'),
    JSON.stringify(manifest, null, 2) + '\n',
  );

  console.log('\nBuild complete!');
  console.log(`  Puzzles written: ${totalWritten.toLocaleString()}`);
  console.log(`  Shards created:  ${manifestShards.length}`);
  console.log(`  Rating range:    ${manifest.ratingMin} - ${manifest.ratingMax}`);
  console.log(`  Skipped (filter): ${skippedFiltered.toLocaleString()}`);
  console.log(`  Skipped (invalid): ${skippedInvalid.toLocaleString()}`);
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (isDirectRun) {
  run().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
