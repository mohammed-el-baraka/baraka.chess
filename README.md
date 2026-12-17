# baraka.chess — Chess Tactics & Puzzle Trainer (Web + Android)

A unified **Material Design 3 (`#A78BFA` Amethyst)** Chess Tactics & Puzzle Training platform spanning:
1. **Web App (GitHub Pages):** https://mohammed-el-baraka.github.io/baraka.chess/
2. **Android App (Flutter + Kotlin):** `mobile/baraka_chess_app` (`com.barakachess.app`, `minSdk = 24`, `targetSdk = 36`)

Both platforms share the exact same **Lichess Open Database (CC0)** puzzle schema, compact rating-band JSON shards, Amethyst board palette (`#F3EFFD` / `#A78BFA`), Material 3 color tokens, and JSON progress backup format.

---

## Visual Identity (Material Design 3 + `#A78BFA`)

- **Dark Mode:** Background `#0F0D1A`, Card/Surface `#1A162B`, Elevated Surface `#241E3A`, Primary `#A78BFA`, Primary Container `#3B2D6E`, On-Surface `#F5F3FF`
- **Light Mode:** Background `#FAF8FF`, Card/Surface `#FFFFFF`, Primary `#7C3AED`, Primary Container `#EDE9FE`, On-Surface `#1E1B2E`
- **Default Board Palette — Amethyst:** Light `#F3EFFD`, Dark `#A78BFA`, Last Move `rgba(253, 224, 71, 0.45)`, Legal Move `rgba(76, 29, 149, 0.35)`, Selected `rgba(124, 58, 237, 0.40)`, Check `#EF4444` glow (plus *Walnut, Slate, Emerald, Marble, Obsidian* selectable in Settings).

---

## Web App Quick Start

```bash
npm install
npm run dev
```

Verification & build scripts:

```bash
npm run build:puzzles  # Rebuild public/puzzles/ shards from scripts/sample-puzzles.csv
npm run verify:puzzles # Validate manifest integrity & chess.js legality of all puzzles
npm test               # Run Vitest suite (engine, rating, storage, loader, dataset)
npm run build          # Type-check and build production static bundle into dist/
```

### Ingesting the Open Lichess Puzzle Database (CC0)

Download `lichess_db_puzzle.csv.zst` from [database.lichess.org/#puzzles](https://database.lichess.org/#puzzles) and run the streaming sharding pipeline:

```bash
node scripts/build-puzzles.mjs \
  --input path/to/lichess_db_puzzle.csv.zst \
  --output public/puzzles \
  --source "Lichess Open Puzzle DB (Filtered)" \
  --min-popularity 90 \
  --min-plays 500 \
  --max-per-band 3000 \
  --max-per-shard 1000
npm run verify:puzzles
```

- Raw `.csv` and `.csv.zst` files are gitignored automatically so huge dumps never break repository pushes.
- For hosting 100,000+ puzzles externally (Cloudflare R2 / S3 / jsDelivr), set `VITE_PUZZLE_DATA_URL` in GitHub Actions variables or paste the shard directory URL into **Settings → External Shard Base URL** in either the web or Android app.

### GitHub Pages Deployment

The workflow at [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) automatically builds and deploys `dist/` to GitHub Pages on push to `main`:
- Live URL: **https://mohammed-el-baraka.github.io/baraka.chess/**
- Rename your GitHub repo to `baraka.chess` (or keep `VITE_BASE_PATH="/baraka.chess/"`) and set **Settings → Pages → Source: GitHub Actions**.

---

## Android App (`mobile/baraka_chess_app`)

Built with **Flutter (Dart) + Kotlin** (`com.barakachess.app`, `minSdk = 24`, `targetSdk = 36`, `useMaterial3: true`), featuring:
- Offline-first bundled verified puzzle shards (`assets/puzzles/`) + optional external shard URL override
- Full chess rules & interactive board (`dartchess` + `chessground`) supporting tap-to-move, drag-and-drop, smooth animations, arrows, and pawn promotion (`Q/R/B/N`)
- Rated Adaptive, Themes & Rating Filter, and Mistakes & Weaknesses modes
- 2-step hints, retry, solution step-through (`|< < > >|`), free Analyze Position mode, haptics/audio toggles, `SharedPreferences` local storage, JSON export/import backup, and About screen crediting Lichess (CC0)

### Build & Test Commands

```bash
cd mobile/baraka_chess_app
flutter pub get
flutter analyze
flutter test
flutter build appbundle --release
```

### Release Signing (`key.properties`)

1. Generate your upload keystore (keep it outside Git!):
   ```bash
   keytool -genkey -v -keystore ~/baraka-chess-upload.jks \
     -keyalg RSA -keysize 2048 -validity 10000 -alias upload
   ```
2. Copy `mobile/baraka_chess_app/android/key.properties.example` to `mobile/baraka_chess_app/android/key.properties` and fill in your keystore path and passwords (`key.properties` and `*.jks` are gitignored).
3. Run `flutter build appbundle --release` to produce `mobile/baraka_chess_app/build/app/outputs/bundle/release/app-release.aab`.

---

## Project Structure

```text
├── .github/workflows/deploy.yml        # Automated GitHub Pages deployment
├── public/
│   ├── favicon.svg                     # baraka.chess squircle Knight icon
│   ├── manifest.webmanifest            # Web App Manifest (#0F0D1A / #A78BFA)
│   └── puzzles/                        # manifest.json + 8 rating-band JSON shards
├── scripts/                            # Lichess CSV/.zst sharder & dataset verifier
├── src/                                # baraka.chess React + TypeScript M3 web app
└── mobile/baraka_chess_app/            # baraka.chess Flutter + Kotlin Android app
```
