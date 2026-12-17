# Chessy — Chess Tactics & Puzzle Trainer

A responsive, 100% client-side Chess Tactics & Puzzle Training web application engineered for both desktop and mobile screens and designed to deploy cleanly to **GitHub Pages**.

Built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **`chess.js`** (rules & move validation), and **`@lichess-org/chessground`** (Lichess's touch-capable board engine).

---

## Features

- **Authentic Puzzle Flow (Lichess Format)**
  - Loads positions from FEN, automatically plays the opponent's setup move with smooth animation and audio feedback, and prompts the side to move and tactical objective.
  - Real move legality & solution validation via `chess.js` (including automatic acceptance of alternate immediate checkmates and accessible **pawn promotion** selection for Queen, Rook, Bishop, and Knight).
  - Multi-move puzzle auto-responses, progressive 2-step **Hint** arrows/highlights, immediate **Retry**, full **Solution** step-through (`|<` `<` `>` `>|`), and an interactive **Analyze Position** sandbox for exploring variations freely.
- **Three Training Modes**
  - **Rated Adaptive:** Glicko-inspired Elo rating that dynamically loads puzzle shards around your current rating and updates after each attempt.
  - **Themes & Rating Filter:** Filter by tactical motifs (*Fork, Pin, Skewer, Discovered Attack, Double Check, Back Rank Mate, Smothered Mate, Mate in 1/2/3, Sacrifice, Deflection, Attraction, Promotion, Trapped Piece, Intermezzo, X-Ray, Quiet Move, Endgame*) and rating range.
  - **Mistakes & Weaknesses:** Missed or revealed puzzles automatically enter your review queue until solved cleanly, alongside a weakest-themes breakdown.
- **Mobile & Desktop Ergonomics**
  - **Desktop:** Spacious zero-scroll split workspace with the chessboard prominent on the left/center and live status, move history, and controls on the right.
  - **Mobile:** `touch-action: none` prevents accidental scrolling/zooming while dragging pieces; supports **both** tap-to-select/tap-to-move and drag-and-drop, paired with a thumb-friendly bottom bar and slide-over drawers.
- **Visual Polish & Synthesized Audio**
  - Dark & Light UI themes, 5 crisp board palettes (*Walnut, Slate, Emerald, Marble, Obsidian*), 3 piece styles, and subtle zero-dependency Web Audio sound effects with mute toggle.
- **Local Persistence & Portability**
  - Saves puzzle rating, streaks, solved/failed history, theme accuracy, mistake queue, and preferences in `localStorage`, with one-click **JSON Export / Import** backup.

---

## Quick Start

```bash
npm install
npm run dev
```

Useful commands:

```bash
npm run build          # Type-check and build production static bundle into dist/
npm run preview        # Preview the production build locally
npm test               # Run unit tests (engine, rating, storage, loader, dataset)
npm run build:puzzles  # Rebuild public/puzzles/ shards from scripts/sample-puzzles.csv
npm run verify:puzzles # Validate manifest integrity & chess.js legality of every puzzle
```

A verified starter dataset (**120 puzzles across all 8 rating bands from 610 to 2380 and 24 themes**) is bundled in `public/puzzles/` so the app runs out of the box immediately.

---

## Ingesting the Open Lichess Puzzle Database

Chessy uses the open [Lichess Puzzle Database](https://database.lichess.org/#puzzles) (CC0 Public Domain) CSV schema:

```text
PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags
```

Because the raw Lichess CSV exceeds 1 GB (~4.5M+ puzzles), pushing it raw to GitHub will fail and loading it in a browser will stall. Instead, `scripts/build-puzzles.mjs` streams the file in constant memory, filters for high-quality puzzles, and shards them into compact JSON chunks indexed by `public/puzzles/manifest.json`.

### Option A — Bundle 10,000–50,000 High-Quality Puzzles Directly on GitHub Pages

1. Download the Lichess puzzle archive from [database.lichess.org/#puzzles](https://database.lichess.org/#puzzles) (`lichess_db_puzzle.csv.zst`, ~250 MB compressed).
2. Make sure `zstd` is installed (`brew install zstd` on macOS, `sudo apt install zstd` on Linux), or decompress it to `lichess_db_puzzle.csv` first.
3. Run the streaming sharding pipeline (example: keep the top **3,000** highest-popularity puzzles per rating band = **~24,000 puzzles** split into ~150 KB JSON chunks, ~35 KB gzipped each):

```bash
node scripts/build-puzzles.mjs \
  --input path/to/lichess_db_puzzle.csv.zst \
  --output public/puzzles \
  --source "Lichess Open Puzzle DB (Filtered)" \
  --min-popularity 90 \
  --min-plays 500 \
  --max-per-band 3000 \
  --max-per-shard 1000
```

4. Verify the generated shards:

```bash
npm run verify:puzzles
```

5. Commit `public/puzzles/` (raw `.csv` / `.csv.zst` files are already gitignored in `.gitignore`) and push to `main`.

### Option B — Host Hundreds of Thousands of Shards Externally (CDN / R2 / GitHub Release)

If you want to serve 200,000–1,000,000+ sharded puzzles without bloating your Git repository:

1. Generate shards into an external output folder (e.g. `tmp/puzzles-large`):

```bash
node scripts/build-puzzles.mjs \
  --input path/to/lichess_db_puzzle.csv.zst \
  --output tmp/puzzles-large \
  --min-popularity 85 \
  --min-plays 200 \
  --max-per-band 50000 \
  --max-per-shard 2000
```

2. Upload `manifest.json` and all `band-*.json` shard files to any CORS-enabled static host (Cloudflare R2, S3 + CloudFront, jsDelivr, or a dedicated static data repo).
3. Point Chessy to that directory either:
   - **At build time (CI/Pages):** Set a GitHub Actions repository variable `VITE_PUZZLE_DATA_URL` (e.g. `https://cdn.example.com/chessy-puzzles`), OR
   - **At runtime:** Open **Settings → External Shard Base URL** in the app UI and paste your shard directory URL.

The client only downloads `manifest.json` on startup, then fetches individual rating-band shards **on demand** based on your current rating or selected theme/rating filters.

### Compact Shard Format

Each shard encodes puzzles as compact tuples to reduce static JSON size by ~40%:

```json
{
  "version": 1,
  "id": "band-1400-1599",
  "minRating": 1400,
  "maxRating": 1599,
  "count": 1000,
  "fields": ["id", "fen", "moves", "rating", "rd", "popularity", "themes", "openingTags", "gameUrl"],
  "puzzles": [
    ["00sHx", "q3k1nr/1pp1nQpp/3p4/1P2p3/4P3/B1PP1b2/B5PP/5K2 b k - 0 17", "e8d7 a2e6 d7d8 f7f8", 1760, 80, 96, ["mate", "mateIn2", "middlegame"], ["Italian_Game"], "https://lichess.org/..."]
  ]
}
```

---

## Deploying to GitHub Pages

This repository includes a ready-to-use GitHub Actions workflow at [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml).

1. Push this repository to GitHub (default branch `main`).
2. In your GitHub repository, open **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Push any commit to `main` (or run **Actions → Deploy Chessy to GitHub Pages → Run workflow**).

The workflow automatically:
- Installs dependencies and verifies the puzzle dataset + unit tests.
- Sets `VITE_BASE_PATH` automatically to `/` for user sites (`<user>.github.io`) or `/<repo-name>/` for project sites (`<user>.github.io/<repo-name>/`).
- Builds `dist/` and deploys directly to GitHub Pages with zero backend requirements.

---

## Keyboard Shortcuts (Desktop)

| Key | Action |
| --- | --- |
| `H` | Show progressive Hint (piece highlight → move arrow) |
| `R` | Retry current puzzle |
| `S` | Reveal full solution |
| `A` | Toggle Analyze Position sandbox |
| `F` | Flip board orientation |
| `←` / `→` | Step backward / forward through moves |
| `Space` / `Enter` | Load Next Puzzle (once solved or revealed) |
| `Q` `R` `B` `N` / `Esc` | Pick promotion piece / cancel promotion |

---

## Project Structure

```text
├── .github/workflows/deploy.yml   # Automated GitHub Pages CI/CD
├── public/puzzles/                # Starter manifest.json + rating-band JSON shards
├── scripts/
│   ├── build-puzzles.mjs          # Streaming Lichess CSV/.zst -> sharded JSON pipeline
│   ├── verify-dataset.mjs         # Dataset manifest & chess.js legality verifier
│   └── sample-puzzles.csv         # 120 verified starter puzzles in Lichess CSV format
├── src/
│   ├── components/                # ChessBoard, Header, ControlPanel, Drawers & Modals
│   ├── data/themes.ts             # Tactical theme catalog, labels, objective cues
│   ├── hooks/usePuzzleSession.ts  # Puzzle state machine, auto-replies, hints, analysis
│   ├── lib/                       # chessEngine, puzzleLoader, rating, storage, audio
│   ├── styles/board-themes.css    # 5 board palettes, piece styles & touch ergonomics
│   └── types/puzzle.ts            # Shared TypeScript types
└── vite.config.ts                 # GitHub Pages base-path & chunking config
```
