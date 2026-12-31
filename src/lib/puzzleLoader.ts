import type {
  CompactPuzzleTuple,
  FilterOptions,
  Puzzle,
  PuzzleManifest,
  ShardFile,
  ShardMetadata,
  SideColor,
} from '../types/puzzle';
import { getPlayerColorFromPuzzle } from './chessEngine';

const MAX_CACHED_SHARDS = 6;

function normalizeBaseUrl(url: string): string {
  return url.replace(/\/+$/, '');
}

export function resolveDefaultPuzzleBaseUrl(): string {
  const envUrl = import.meta.env.VITE_PUZZLE_DATA_URL as string | undefined;
  if (envUrl && envUrl.trim()) {
    return normalizeBaseUrl(envUrl.trim());
  }
  const viteBase = import.meta.env.BASE_URL || './';
  if (viteBase === './' || viteBase === '.') {
    return './puzzles';
  }
  return `${normalizeBaseUrl(viteBase)}/puzzles`;
}

function expandGameRef(gameRef?: string): string | undefined {
  if (!gameRef) return undefined;
  if (gameRef.startsWith('http://') || gameRef.startsWith('https://')) {
    return gameRef;
  }
  return `https://lichess.org/${gameRef.replace('/b#', '/black#')}`;
}

function hydrateTuple(tuple: CompactPuzzleTuple): Puzzle {
  const [id, fen, movesStr, rating, rd, popularity, themes, openingTags, gameUrl] = tuple;
  return {
    id,
    fen,
    moves: movesStr.trim().split(/\s+/).filter(Boolean),
    rating,
    rd: rd ?? 75,
    popularity: popularity ?? 95,
    themes: Array.isArray(themes) ? themes : [],
    openingTags: Array.isArray(openingTags) ? openingTags : [],
    ...(gameUrl ? { gameUrl: expandGameRef(gameUrl) } : {}),
  };
}

export function decodeShardPayload(data: ShardFile): Puzzle[] {
  if (data.version === 2 && typeof data.packed === 'string') {
    const themeTable = data.themeTable ?? [];
    const openingTable = data.openingTable ?? [];
    const raw = data.packed;
    if (!raw) return [];

    const lines = raw.split('\n');
    const puzzles: Puzzle[] = [];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!line) continue;
      const parts = line.split('|');
      if (parts.length < 4) continue;
      const id = parts[0];
      const fen = parts[1];
      const moves = parts[2].split(' ').filter(Boolean);
      const rating = Number.parseInt(parts[3], 10);
      const themeCsv = parts[4] || '';
      const openingCsv = parts[5] || '';
      const gameUrl = expandGameRef(parts[6]);

      const themes: string[] = [];
      if (themeCsv) {
        const tParts = themeCsv.split(',');
        for (let j = 0; j < tParts.length; j++) {
          const mapped = themeTable[Number.parseInt(tParts[j], 36)];
          if (mapped) themes.push(mapped);
        }
      }

      const openingTags: string[] = [];
      if (openingCsv) {
        const oParts = openingCsv.split(',');
        for (let j = 0; j < oParts.length; j++) {
          const mapped = openingTable[Number.parseInt(oParts[j], 36)];
          if (mapped) openingTags.push(mapped);
        }
      }

      puzzles.push({
        id,
        fen,
        moves,
        rating,
        rd: 75,
        popularity: 95,
        themes,
        openingTags,
        ...(gameUrl ? { gameUrl } : {}),
      });
    }
    return puzzles;
  }

  return (data.puzzles ?? []).map(hydrateTuple);
}

export class PuzzleRepository {
  private baseUrl: string;
  private manifest: PuzzleManifest | null = null;
  private manifestPromise: Promise<PuzzleManifest> | null = null;
  // Map insertion order acts as LRU order (most recently used at the end)
  private shardCache = new Map<string, Puzzle[]>();
  private shardPromises = new Map<string, Promise<Puzzle[]>>();
  private puzzleIndex = new Map<string, Puzzle>();

  constructor(customBaseUrl?: string) {
    this.baseUrl =
      customBaseUrl && customBaseUrl.trim()
        ? normalizeBaseUrl(customBaseUrl.trim())
        : resolveDefaultPuzzleBaseUrl();
  }

  getBaseUrl(): string {
    return this.baseUrl;
  }

  getLoadedShardIds(): string[] {
    return Array.from(this.shardCache.keys());
  }

  getLoadedPuzzleCount(): number {
    return this.puzzleIndex.size;
  }

  setBaseUrl(nextBaseUrl?: string): void {
    const resolved =
      nextBaseUrl && nextBaseUrl.trim()
        ? normalizeBaseUrl(nextBaseUrl.trim())
        : resolveDefaultPuzzleBaseUrl();
    if (resolved !== this.baseUrl) {
      this.baseUrl = resolved;
      this.manifest = null;
      this.manifestPromise = null;
      this.shardCache.clear();
      this.shardPromises.clear();
      this.puzzleIndex.clear();
    }
  }

  private touchShardLru(shardId: string, puzzles: Puzzle[]): void {
    if (this.shardCache.has(shardId)) {
      this.shardCache.delete(shardId);
    }
    this.shardCache.set(shardId, puzzles);

    while (this.shardCache.size > MAX_CACHED_SHARDS) {
      const oldestKey = this.shardCache.keys().next().value;
      if (!oldestKey) break;
      const evicted = this.shardCache.get(oldestKey);
      this.shardCache.delete(oldestKey);
      if (evicted) {
        for (const p of evicted) {
          this.puzzleIndex.delete(p.id);
        }
      }
    }
  }

  async getManifest(): Promise<PuzzleManifest> {
    if (this.manifest) return this.manifest;
    if (!this.manifestPromise) {
      const url = `${this.baseUrl}/manifest.json`;
      this.manifestPromise = fetch(url)
        .then(async (res) => {
          if (!res.ok) {
            throw new Error(`Failed to fetch puzzle manifest (${res.status}) from ${url}`);
          }
          const data = (await res.json()) as PuzzleManifest;
          if (!data || !Array.isArray(data.shards)) {
            throw new Error('Invalid puzzle manifest format');
          }
          this.manifest = data;
          return data;
        })
        .catch((err) => {
          this.manifestPromise = null;
          throw err;
        });
    }
    return this.manifestPromise;
  }

  async loadShard(shard: ShardMetadata): Promise<Puzzle[]> {
    const cached = this.shardCache.get(shard.id);
    if (cached) {
      this.touchShardLru(shard.id, cached);
      return cached;
    }

    const existingPromise = this.shardPromises.get(shard.id);
    if (existingPromise) return existingPromise;

    const url = `${this.baseUrl}/${shard.file}`;
    const promise = fetch(url)
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`Failed to load shard "${shard.id}" (${res.status})`);
        }
        const data = (await res.json()) as ShardFile;
        const puzzles = decodeShardPayload(data);
        for (const p of puzzles) {
          this.puzzleIndex.set(p.id, p);
        }
        this.touchShardLru(shard.id, puzzles);
        return puzzles;
      })
      .finally(() => {
        this.shardPromises.delete(shard.id);
      });

    this.shardPromises.set(shard.id, promise);
    return promise;
  }

  /**
   * Finds shards whose rating range overlaps [minRating, maxRating] and
   * (if themes are selected) contain at least one puzzle with a selected theme.
   */
  getMatchingShards(manifest: PuzzleManifest, filter: FilterOptions): ShardMetadata[] {
    return manifest.shards.filter((s) => {
      const ratingOverlaps = s.maxRating >= filter.minRating && s.minRating <= filter.maxRating;
      if (!ratingOverlaps) return false;
      if (filter.themes.length === 0) return true;
      return filter.themes.some((t) => (s.themes[t] || 0) > 0);
    });
  }

  /**
   * Estimates matching puzzle count directly from manifest metadata without
   * downloading every shard upfront (crucial for mobile bandwidth & low-end RAM).
   */
  private estimateMatchingCount(shards: ShardMetadata[], filter: FilterOptions): number {
    let total = 0;
    for (const s of shards) {
      const shardSpan = Math.max(1, s.maxRating - s.minRating);
      const overlapMin = Math.max(s.minRating, filter.minRating);
      const overlapMax = Math.min(s.maxRating, filter.maxRating);
      const ratio = Math.max(0.15, Math.min(1, (overlapMax - overlapMin + 1) / (shardSpan + 1)));

      if (filter.themes.length === 0) {
        total += Math.round(s.count * ratio);
      } else if (filter.themes.length === 1) {
        total += Math.round((s.themes[filter.themes[0]] || 0) * ratio);
      } else {
        const sum = filter.themes.reduce((acc, t) => acc + (s.themes[t] || 0), 0);
        total += Math.round(Math.min(s.count, sum) * ratio);
      }
    }
    return total;
  }

  /**
   * Picks the next adaptive puzzle near the user's current rating,
   * fetching only the relevant rating-band shard(s) on demand.
   */
  async pickAdaptivePuzzle(
    userRating: number,
    seenIds: Set<string>,
    excludeId?: string,
    preferredColor?: SideColor,
  ): Promise<Puzzle | null> {
    const manifest = await this.getManifest();
    if (manifest.shards.length === 0) return null;

    // Sort shards by distance from user's rating, breaking ties randomly among equal-band chunks
    const jitter = new Map<string, number>();
    for (const s of manifest.shards) jitter.set(s.id, Math.random());

    const sortedShards = [...manifest.shards].sort((a, b) => {
      const distA =
        userRating < a.minRating
          ? a.minRating - userRating
          : userRating > a.maxRating
            ? userRating - a.maxRating
            : 0;
      const distB =
        userRating < b.minRating
          ? b.minRating - userRating
          : userRating > b.maxRating
            ? userRating - b.maxRating
            : 0;
      if (distA !== distB) return distA - distB;
      return (jitter.get(a.id) ?? 0) - (jitter.get(b.id) ?? 0);
    });

    const candidatePool: Puzzle[] = [];
    for (let i = 0; i < sortedShards.length; i++) {
      const loaded = await this.loadShard(sortedShards[i]);
      candidatePool.push(...loaded);

      const unseenNear = candidatePool.filter(
        (p) =>
          p.id !== excludeId &&
          !seenIds.has(p.id) &&
          Math.abs(p.rating - userRating) <= 180,
      );
      if (unseenNear.length >= 6) {
        return weightedPickClosest(unseenNear, userRating, preferredColor);
      }

      if (i >= 1) {
        const unseenAny = candidatePool.filter((p) => p.id !== excludeId && !seenIds.has(p.id));
        if (unseenAny.length > 0) {
          return weightedPickClosest(unseenAny, userRating, preferredColor);
        }
      }
    }

    const unseenFallback = candidatePool.filter((p) => p.id !== excludeId && !seenIds.has(p.id));
    if (unseenFallback.length > 0) {
      return weightedPickClosest(unseenFallback, userRating, preferredColor);
    }

    const recycle = candidatePool.filter((p) => p.id !== excludeId);
    if (recycle.length > 0) {
      return weightedPickClosest(recycle, userRating, preferredColor);
    }
    return candidatePool[0] ?? null;
  }

  /**
   * Picks a puzzle matching custom theme + rating range filters.
   * Lazily loads ONE weighted-random matching shard first instead of fetching
   * all shards simultaneously, keeping memory & latency minimal on mobile devices.
   */
  async pickFilteredPuzzle(
    filter: FilterOptions,
    seenIds: Set<string>,
    excludeId?: string,
  ): Promise<{ puzzle: Puzzle | null; totalMatching: number }> {
    const manifest = await this.getManifest();
    const matchingShards = this.getMatchingShards(manifest, filter);
    if (matchingShards.length === 0) {
      return { puzzle: null, totalMatching: 0 };
    }

    const estimatedTotal = this.estimateMatchingCount(matchingShards, filter);

    // Order shards using weighted random sampling so shards with more matches are favored
    // while keeping variety across all rating bands
    const orderedShards = weightedShuffleShards(matchingShards, filter);

    const recycleFallback: Puzzle[] = [];
    let exactCountAccum = 0;
    let loadedAll = true;

    for (let i = 0; i < orderedShards.length; i++) {
      const loaded = await this.loadShard(orderedShards[i]);
      const matchingInShard = loaded.filter((p) => {
        if (p.rating < filter.minRating || p.rating > filter.maxRating) return false;
        if (filter.themes.length > 0 && !filter.themes.some((t) => p.themes.includes(t))) {
          return false;
        }
        return true;
      });

      exactCountAccum += matchingInShard.length;

      const unseenInShard = matchingInShard.filter(
        (p) => p.id !== excludeId && !seenIds.has(p.id),
      );
      if (unseenInShard.length > 0) {
        if (i < orderedShards.length - 1) loadedAll = false;
        const picked = unseenInShard[Math.floor(Math.random() * unseenInShard.length)];
        return {
          puzzle: picked,
          totalMatching: loadedAll ? exactCountAccum : Math.max(exactCountAccum, estimatedTotal),
        };
      }

      if (!filter.unseenOnly && recycleFallback.length < 32) {
        for (const p of matchingInShard) {
          if (p.id !== excludeId) recycleFallback.push(p);
        }
      }
    }

    if (exactCountAccum === 0) {
      return { puzzle: null, totalMatching: 0 };
    }

    if (filter.unseenOnly) {
      return { puzzle: null, totalMatching: exactCountAccum };
    }

    if (recycleFallback.length > 0) {
      const picked = recycleFallback[Math.floor(Math.random() * recycleFallback.length)];
      return { puzzle: picked, totalMatching: exactCountAccum };
    }

    return { puzzle: null, totalMatching: exactCountAccum };
  }

  /**
   * Loads a specific puzzle by ID (used for Mistake Review queue).
   * Uses ratingHint to load the target shard first without downloading everything.
   */
  async getPuzzleById(puzzleId: string, ratingHint?: number): Promise<Puzzle | null> {
    const cached = this.puzzleIndex.get(puzzleId);
    if (cached) return cached;

    const manifest = await this.getManifest();
    const orderedShards = [...manifest.shards].sort((a, b) => {
      if (ratingHint == null) return 0;
      const exactA = ratingHint >= a.minRating && ratingHint <= a.maxRating ? 0 : 1;
      const exactB = ratingHint >= b.minRating && ratingHint <= b.maxRating ? 0 : 1;
      if (exactA !== exactB) return exactA - exactB;
      const inA = ratingHint >= a.bandMin && ratingHint <= a.bandMax ? 0 : 1;
      const inB = ratingHint >= b.bandMin && ratingHint <= b.bandMax ? 0 : 1;
      if (inA !== inB) return inA - inB;
      const midA = (a.minRating + a.maxRating) / 2;
      const midB = (b.minRating + b.maxRating) / 2;
      return Math.abs(midA - ratingHint) - Math.abs(midB - ratingHint);
    });

    for (const shard of orderedShards) {
      await this.loadShard(shard);
      const found = this.puzzleIndex.get(puzzleId);
      if (found) return found;
    }

    return null;
  }
}

function weightedShuffleShards(shards: ShardMetadata[], filter: FilterOptions): ShardMetadata[] {
  const scored = shards.map((s) => {
    const weight =
      filter.themes.length === 0
        ? s.count
        : Math.max(
            1,
            filter.themes.reduce((acc, t) => acc + (s.themes[t] || 0), 0),
          );
    // Exponential race key for weighted random permutation without replacement
    const key = Math.pow(Math.random(), 1 / weight);
    return { shard: s, key };
  });
  scored.sort((a, b) => b.key - a.key);
  return scored.map((x) => x.shard);
}

function weightedPickClosest(
  puzzles: Puzzle[],
  targetRating: number,
  preferredColor?: SideColor,
): Puzzle {
  const sorted = [...puzzles].sort(
    (a, b) => Math.abs(a.rating - targetRating) - Math.abs(b.rating - targetRating),
  );
  const topN = sorted.slice(0, Math.min(14, sorted.length));
  if (preferredColor) {
    const colorMatches = topN.filter((p) => getPlayerColorFromPuzzle(p) === preferredColor);
    if (colorMatches.length > 0 && Math.random() < 0.72) {
      return colorMatches[Math.floor(Math.random() * colorMatches.length)];
    }
  }
  return topN[Math.floor(Math.random() * topN.length)];
}

export const puzzleRepo = new PuzzleRepository();
