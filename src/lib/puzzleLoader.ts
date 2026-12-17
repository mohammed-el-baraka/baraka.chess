import type {
  CompactPuzzleTuple,
  FilterOptions,
  Puzzle,
  PuzzleManifest,
  ShardFile,
  ShardMetadata,
} from '../types/puzzle';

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

function hydrateTuple(tuple: CompactPuzzleTuple): Puzzle {
  const [id, fen, movesStr, rating, rd, popularity, themes, openingTags, gameUrl] = tuple;
  return {
    id,
    fen,
    moves: movesStr.trim().split(/\s+/).filter(Boolean),
    rating,
    rd: rd ?? 75,
    popularity: popularity ?? 90,
    themes: Array.isArray(themes) ? themes : [],
    openingTags: Array.isArray(openingTags) ? openingTags : [],
    ...(gameUrl ? { gameUrl } : {}),
  };
}

export class PuzzleRepository {
  private baseUrl: string;
  private manifest: PuzzleManifest | null = null;
  private manifestPromise: Promise<PuzzleManifest> | null = null;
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
    if (cached) return cached;

    const existingPromise = this.shardPromises.get(shard.id);
    if (existingPromise) return existingPromise;

    const url = `${this.baseUrl}/${shard.file}`;
    const promise = fetch(url)
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`Failed to load shard "${shard.id}" (${res.status})`);
        }
        const data = (await res.json()) as ShardFile;
        const puzzles = (data.puzzles || []).map(hydrateTuple);
        this.shardCache.set(shard.id, puzzles);
        for (const p of puzzles) {
          this.puzzleIndex.set(p.id, p);
        }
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
   * Picks the next adaptive puzzle near the user's current rating,
   * fetching only the relevant rating-band shard(s) on demand.
   */
  async pickAdaptivePuzzle(
    userRating: number,
    seenIds: Set<string>,
    excludeId?: string,
  ): Promise<Puzzle | null> {
    const manifest = await this.getManifest();
    if (manifest.shards.length === 0) return null;

    // Sort shards by distance from user's rating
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
      return distA - distB;
    });

    // Load closest shard first, expanding to neighbor shards if needed
    const candidatePool: Puzzle[] = [];
    for (let i = 0; i < sortedShards.length; i++) {
      const loaded = await this.loadShard(sortedShards[i]);
      candidatePool.push(...loaded);

      const unseenNear = candidatePool.filter(
        (p) =>
          p.id !== excludeId &&
          !seenIds.has(p.id) &&
          Math.abs(p.rating - userRating) <= 220,
      );
      if (unseenNear.length >= 3) {
        return weightedPickClosest(unseenNear, userRating);
      }

      // After loading at least 2 shards, if we have any unseen puzzle, pick the closest
      if (i >= 1) {
        const unseenAny = candidatePool.filter((p) => p.id !== excludeId && !seenIds.has(p.id));
        if (unseenAny.length > 0) {
          return weightedPickClosest(unseenAny, userRating);
        }
      }
    }

    // All puzzles seen — recycle closest puzzles excluding the one just played
    const recycle = candidatePool.filter((p) => p.id !== excludeId);
    if (recycle.length > 0) {
      return weightedPickClosest(recycle, userRating);
    }
    return candidatePool[0] ?? null;
  }

  /**
   * Picks a puzzle matching custom theme + rating range filters.
   * Dynamically fetches only shards that match the criteria.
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

    // Load matching shards (shuffle order if there are many chunks so variety stays high)
    const loadedArrays = await Promise.all(matchingShards.map((s) => this.loadShard(s)));
    const all = loadedArrays.flat().filter((p) => {
      if (p.rating < filter.minRating || p.rating > filter.maxRating) return false;
      if (filter.themes.length > 0 && !filter.themes.some((t) => p.themes.includes(t))) {
        return false;
      }
      return true;
    });

    if (all.length === 0) return { puzzle: null, totalMatching: 0 };

    const unseen = all.filter((p) => p.id !== excludeId && !seenIds.has(p.id));
    if (unseen.length > 0) {
      const picked = unseen[Math.floor(Math.random() * unseen.length)];
      return { puzzle: picked, totalMatching: all.length };
    }

    if (filter.unseenOnly) {
      return { puzzle: null, totalMatching: all.length };
    }

    const pool = all.filter((p) => p.id !== excludeId);
    const picked = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : all[0];
    return { puzzle: picked, totalMatching: all.length };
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

function weightedPickClosest(puzzles: Puzzle[], targetRating: number): Puzzle {
  const sorted = [...puzzles].sort(
    (a, b) => Math.abs(a.rating - targetRating) - Math.abs(b.rating - targetRating),
  );
  // Pick randomly among the top 6 closest puzzles so sessions feel fresh while staying calibrated
  const topN = sorted.slice(0, Math.min(6, sorted.length));
  return topN[Math.floor(Math.random() * topN.length)];
}

export const puzzleRepo = new PuzzleRepository();
