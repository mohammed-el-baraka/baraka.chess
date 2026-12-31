#!/usr/bin/env node
/**
 * baraka.chess Puzzle Dataset Pipeline (Lichess CSV / .csv.gz / .csv.zst -> Compact v2 Shards)
 *
 * Streams verified Lichess puzzle CSV files (.csv, .csv.gz via node:zlib, or .csv.zst via zstd),
 * enforces anti-symmetry deduplication (no White/Black color-reversed or mirrored duplicates),
 * validates legality with chess.js, and outputs ultra-lightweight v2 dictionary-packed shards
 * + manifest.json for both Web (public/puzzles) and Android (mobile/.../assets/puzzles).
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import readline from 'node:readline';
import { spawn } from 'node:child_process';
import { Chess } from 'chess.js';
import { canonicalBoardKey, hasInternalSymmetry } from './symmetry.mjs';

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
    input: 'scripts/verified-puzzles.csv.gz',
    outputs: ['public/puzzles'],
    source: 'Lichess Open Database (CC0) · Stockfish 19 Verified',
    minPopularity: -100,
    minPlays: 0,
    minRating: 400,
    maxRating: 3500,
    maxPerBand: Infinity,
    maxPerShard: 800,
    formatVersion: 2,
    allowSymmetric: false,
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
        args.outputs = [next()];
        break;
      case '--also-output':
        args.outputs.push(next());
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
      case '--format-version':
        args.formatVersion = Number(next()) === 1 ? 1 : 2;
        break;
      case '--allow-symmetric':
        args.allowSymmetric = true;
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
  -i, --input <path>         Input Lichess CSV, .csv.gz, or .csv.zst (default: scripts/verified-puzzles.csv.gz)
  -o, --output <dir>         Primary output directory (default: public/puzzles)
      --also-output <dir>    Additional output directory to mirror shards & manifest
      --source <label>       Dataset label written into manifest.json
      --min-popularity <n>   Minimum Lichess popularity score (-100..100)
      --min-plays <n>        Minimum NbPlays count
      --min-rating <n>       Minimum puzzle rating (default: 400)
      --max-rating <n>       Maximum puzzle rating (default: 3500)
      --max-per-band <n>     Cap puzzles kept per rating band
      --max-per-shard <n>    Max puzzles per shard file (default: 800)
      --format-version <1|2> Shard format: 2 = compact dictionary-packed (default), 1 = legacy tuple array
      --validate             Validate every FEN, UCI move line, and symmetry rule
  -h, --help                 Show this help message
`);
}

function parseCsvLine(line) {
  if (!line.includes('"')) {
    return line.split(',');
  }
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

  let postSetupFen = '';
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
    if (idx === 0) postSetupFen = chess.fen();
  }

  return {
    ok: true,
    postSetupFen,
    isCheckmateEnd: chess.isCheckmate(),
    isDrawEnd: !chess.isCheckmate() && chess.isDraw(),
  };
}

function compactGameRef(gameUrl) {
  if (!gameUrl) return '';
  const cleaned = gameUrl.trim().replace('lichess.org/game/', 'lichess.org/');
  const prefix = 'https://lichess.org/';
  if (cleaned.startsWith(prefix)) {
    return cleaned.slice(prefix.length).replace('/black#', '/b#');
  }
  return cleaned;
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

  if (inputPath.endsWith('.gz')) {
    const fileStream = fs.createReadStream(inputPath);
    const gunzip = zlib.createGunzip();
    return { stream: fileStream.pipe(gunzip), proc: null };
  }

  if (inputPath.endsWith('.zst')) {
    const proc = spawn('zstd', ['-dc', inputPath], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    proc.on('error', (err) => {
      console.error(`Failed to spawn "zstd" to decompress ${inputPath}.`);
      throw err;
    });
    return { stream: proc.stdout, proc };
  }

  return { stream: fs.createReadStream(inputPath, { encoding: 'utf8' }), proc: null };
}

function createBandBucket(maxPerBand) {
  const items = [];
  const cap = Number.isFinite(maxPerBand) ? maxPerBand : Infinity;

  return {
    add(record) {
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
      // Deterministic sort: popularity desc, then id asc
      items.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
      return items;
    },
  };
}

function buildCompactShardPayload({ shardId, band, chunkMin, chunkMax, slice }) {
  const themeFreq = new Map();
  const openingFreq = new Map();

  for (const p of slice) {
    for (const t of p.themes) {
      themeFreq.set(t, (themeFreq.get(t) || 0) + 1);
    }
    for (const o of p.openingTags) {
      openingFreq.set(o, (openingFreq.get(o) || 0) + 1);
    }
  }

  const themeTable = [...themeFreq.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name]) => name);
  const themeIdxMap = new Map(themeTable.map((name, i) => [name, i.toString(36)]));

  const openingTable = [...openingFreq.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name]) => name);
  const openingIdxMap = new Map(openingTable.map((name, i) => [name, i.toString(36)]));

  const lines = slice.map((p) => {
    const tCsv = p.themes.map((t) => themeIdxMap.get(t)).join(',');
    const oCsv = p.openingTags.map((o) => openingIdxMap.get(o)).join(',');
    const gRef = compactGameRef(p.gameUrl);
    // id|fen|moves|rating|themeIdxCsv|openingIdxCsv|gameRef
    return `${p.id}|${p.fen}|${p.moves}|${p.rating}|${tCsv}|${oCsv}|${gRef}`;
  });

  return {
    version: 2,
    id: shardId,
    bandMin: band.min,
    bandMax: band.max,
    minRating: chunkMin,
    maxRating: chunkMax,
    count: slice.length,
    themeTable,
    openingTable,
    packed: lines.join('\n'),
  };
}

async function run() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    process.exit(0);
  }

  const inputPath = path.resolve(process.cwd(), args.input);
  const outputDirs = args.outputs.map((d) => path.resolve(process.cwd(), d));

  console.log(`Reading puzzles from: ${inputPath}`);
  console.log(`Output directories:   ${outputDirs.join(', ')}`);

  const { stream } = openInputStream(inputPath);
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

  const buckets = new Map();
  for (const band of RATING_BANDS) {
    buckets.set(band.id, createBandBucket(args.maxPerBand));
  }

  const seenIds = new Set();
  const seenSymmetryKeys = new Set();
  let lineNum = 0;
  let kept = 0;
  let skippedInvalid = 0;
  let skippedSymmetric = 0;
  let skippedFiltered = 0;
  let headerMap = null;

  for await (const rawLine of rl) {
    lineNum++;
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    const cols = parseCsvLine(line);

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
    const popularity = Number.parseInt(cols[idx('Popularity', 5)] || '95', 10);
    const nbPlays = Number.parseInt(cols[idx('NbPlays', 6)] || '500', 10);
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

    let postSetupFen = '';
    if (args.validate) {
      const check = validatePuzzleLegality(fen, moves);
      if (!check.ok) {
        console.warn(`[line ${lineNum}] Invalid puzzle "${id}": ${check.reason}`);
        skippedInvalid++;
        continue;
      }
      if (check.isDrawEnd) {
        console.warn(`[line ${lineNum}] Puzzle "${id}" ends in draw/stalemate!`);
        skippedInvalid++;
        continue;
      }
      postSetupFen = check.postSetupFen;
    }

    if (!args.allowSymmetric) {
      if (hasInternalSymmetry(fen) || (postSetupFen && hasInternalSymmetry(postSetupFen))) {
        skippedSymmetric++;
        continue;
      }
      const preKey = canonicalBoardKey(fen);
      const postKey = postSetupFen ? canonicalBoardKey(postSetupFen) : '';
      if (seenSymmetryKeys.has(preKey) || (postKey && seenSymmetryKeys.has(postKey))) {
        skippedSymmetric++;
        continue;
      }
      seenSymmetryKeys.add(preKey);
      if (postKey) seenSymmetryKeys.add(postKey);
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
      popularity: Number.isNaN(popularity) ? 95 : popularity,
      nbPlays: Number.isNaN(nbPlays) ? 500 : nbPlays,
      themes,
      gameUrl,
      openingTags,
      score,
    });
    kept++;
  }

  for (const outDir of outputDirs) {
    fs.mkdirSync(outDir, { recursive: true });
    for (const existing of fs.readdirSync(outDir)) {
      if (existing.endsWith('.json')) {
        fs.unlinkSync(path.join(outDir, existing));
      }
    }
  }

  const manifestShards = [];
  const globalThemeCounts = {};
  let totalWritten = 0;
  let totalBytesWritten = 0;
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
          : `${band.id}-${String(chunkIdx + 1).padStart(2, '0')}`;
      const fileName = `${shardId}.json`;

      const shardThemeCounts = {};
      let chunkMin = Infinity;
      let chunkMax = -Infinity;

      for (const p of slice) {
        if (p.rating < chunkMin) chunkMin = p.rating;
        if (p.rating > chunkMax) chunkMax = p.rating;
        if (p.rating < actualMinRating) actualMinRating = p.rating;
        if (p.rating > actualMaxRating) actualMaxRating = p.rating;

        for (const theme of p.themes) {
          shardThemeCounts[theme] = (shardThemeCounts[theme] || 0) + 1;
          globalThemeCounts[theme] = (globalThemeCounts[theme] || 0) + 1;
        }
      }

      let shardPayload;
      if (args.formatVersion === 1) {
        const tuples = slice.map((p) => {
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
        shardPayload = {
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
      } else {
        shardPayload = buildCompactShardPayload({
          shardId,
          band,
          chunkMin,
          chunkMax,
          slice,
        });
      }

      const jsonText = JSON.stringify(shardPayload);
      totalBytesWritten += Buffer.byteLength(jsonText, 'utf8');

      for (const outDir of outputDirs) {
        fs.writeFileSync(path.join(outDir, fileName), jsonText);
      }

      manifestShards.push({
        id: shardId,
        file: fileName,
        bandMin: band.min,
        bandMax: band.max,
        minRating: chunkMin,
        maxRating: chunkMax,
        count: slice.length,
        themes: shardThemeCounts,
      });

      totalWritten += slice.length;
    }
  }

  const sortedThemes = Object.fromEntries(
    Object.entries(globalThemeCounts).sort((a, b) => b[1] - a[1]),
  );

  const manifest = {
    version: args.formatVersion,
    generatedAt: new Date().toISOString(),
    source: args.source,
    totalPuzzles: totalWritten,
    ratingMin: Number.isFinite(actualMinRating) ? actualMinRating : 0,
    ratingMax: Number.isFinite(actualMaxRating) ? actualMaxRating : 0,
    themes: sortedThemes,
    shards: manifestShards,
  };

  const manifestJson = JSON.stringify(manifest, null, 2) + '\n';
  for (const outDir of outputDirs) {
    fs.writeFileSync(path.join(outDir, 'manifest.json'), manifestJson);
  }

  console.log('\nBuild complete!');
  console.log(`  Format version:    v${args.formatVersion}`);
  console.log(`  Puzzles written:   ${totalWritten.toLocaleString()}`);
  console.log(`  Shards created:    ${manifestShards.length}`);
  console.log(`  Total shard bytes: ${(totalBytesWritten / 1024).toFixed(1)} KB`);
  console.log(`  Rating range:      ${manifest.ratingMin} - ${manifest.ratingMax}`);
  console.log(`  Skipped (symm):    ${skippedSymmetric.toLocaleString()}`);
  console.log(`  Skipped (filter):  ${skippedFiltered.toLocaleString()}`);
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
