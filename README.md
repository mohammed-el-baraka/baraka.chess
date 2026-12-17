# baraka.chess — Chess Tactics & Puzzle Trainer (Web + Android)

A unified **Forest Green & Warm Ivory** Material Design 3 Chess Tactics & Puzzle Training platform spanning:
1. **Web App (GitHub Pages):** https://mohammed-el-baraka.github.io/baraka.chess/
2. **Android App (Flutter + Kotlin):** `mobile/baraka_chess_app` (`com.barakachess.app`, `minSdk = 24`, `targetSdk = 36`)
3. **Releases & Changelog:** [GitHub Releases](https://github.com/mohammed-el-baraka/baraka.chess/releases) · [CHANGELOG.md](CHANGELOG.md)

Both platforms share the exact same **Lichess Open Database (CC0)** puzzle schema, compact rating-band JSON shards, Forest board palette (`#EDF3E8` / `#4B8062`), exact brand color tokens, and JSON progress backup format.

---

## Visual Identity (Forest Green & Warm Ivory)

**Core Brand Palette (5 Colors):** `#236349` · `#4B8062` · `#EDF3E8` · `#FAFAF7` · `#202B27`

- **Light Mode:** Forest Green `#236349`, Deep Green `#184D38`, Sage Green `#4B8062`, Warm Ivory `#FAFAF7`, Soft Sage `#EDF3E8`, Pure White `#FFFFFF`, Dark Charcoal `#202B27`, Secondary Text `#52605A`, Muted Text `#63716A`, Subtle Border `#E2E6DE`, Muted Gold `#95692D`, Pale Gold `#FAF3E7`
- **Dark Mode:** Primary Green `#AAD4AD`, Light Green `#BCE1B9`, Hover Green `#C4E6C2`, Main Background `#151C18`, Card Background `#1C261F`, Secondary Background `#202B23`, Primary Text `#EEF3E9`, Secondary Text `#BECABE`, Muted Text `#A5B4A5`, Border `#344237`, Gold Accent `#DBBC7B`, Soft Green Surface `#26362A`
- **Default Board Palette — Forest:** Light `#EDF3E8`, Dark `#4B8062`, Last Move `rgba(219, 188, 123, 0.52)`, Selected `rgba(35, 99, 73, 0.42)`, Legal Move `rgba(24, 77, 56, 0.42)`, Check `#EF4444` glow (plus *Walnut, Slate, Amethyst, Marble, Obsidian* selectable in Settings).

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
- Repository: **https://github.com/mohammed-el-baraka/baraka.chess**

---

## Android App (`mobile/baraka_chess_app`)

Built with **Flutter (Dart) + Kotlin** (`com.barakachess.app`, `minSdk = 24`, `targetSdk = 36`, `useMaterial3: true`), featuring:
- Non-scrollable, Chess.com-style locked viewport board so dragging pieces never fights screen scroll
- Offline-first bundled verified puzzle shards (`assets/puzzles/`) + optional external shard URL override
- Full chess rules & interactive board (`dartchess` + `chessground`) supporting tap-to-move, drag-and-drop, smooth animations, arrows, and pawn promotion (`Q/R/B/N`)
- Rated Adaptive, Themes & Rating Filter, and Mistakes & Weaknesses modes
- 2-step hints, retry, solution step-through (`|< < > >|`), free Analyze Position mode, native Kotlin AudioTrack sound effects + haptics toggles, `SharedPreferences` local storage, JSON export/import backup, and About screen crediting Lichess (CC0)
- Prebuilt Android APK downloads available on the [GitHub Releases](https://github.com/mohammed-el-baraka/baraka.chess/releases) page

### Build & Test Commands

```bash
cd mobile/baraka_chess_app
flutter pub get
flutter analyze
flutter test
flutter build apk --release --target-platform android-arm64
flutter build appbundle --release
```

### Release Signing (`key.properties`)

1. Generate your upload keystore (keep it outside Git!):
   ```bash
   keytool -genkeypair -v -keystore ~/baraka-chess-upload.jks \
     -keyalg RSA -keysize 2048 -validity 10000 -alias upload
   ```
2. Copy `mobile/baraka_chess_app/android/key.properties.example` to `mobile/baraka_chess_app/android/key.properties` and fill in your keystore path and passwords (`key.properties` and `*.jks` are gitignored).
3. Run `flutter build appbundle --release` to produce `mobile/baraka_chess_app/build/app/outputs/bundle/release/app-release.aab`.

---

## Project Structure

```text
├── .github/workflows/deploy.yml        # Automated GitHub Pages deployment
├── CHANGELOG.md                        # Versioned release notes
├── public/
│   ├── favicon.svg                     # baraka.chess Forest Green Knight icon
│   ├── manifest.webmanifest            # Web App Manifest (#151C18 / #236349)
│   └── puzzles/                        # manifest.json + 8 rating-band JSON shards
├── scripts/                            # Lichess CSV/.zst sharder & dataset verifier
├── src/                                # baraka.chess React + TypeScript M3 web app
└── mobile/baraka_chess_app/            # baraka.chess Flutter + Kotlin Android app
```
