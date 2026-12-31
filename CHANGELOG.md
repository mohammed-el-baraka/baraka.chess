# Changelog

All notable changes to **baraka.chess** (Web & Android) are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.2.0] - 2026-12-31

### Added
- **12,201 Stockfish-19-Verified Real-Game Puzzles (100× Dataset Expansion):**
  - Replaced the 120 synthetic starter puzzles with **12,201** real human-game puzzles curated from the **Lichess Open Puzzle Database (CC0)** across all 8 rating bands (`613`–`2661` Elo) and 25 tactical motifs (including new dedicated **Underpromotion** filtering).
  - Independently verified 100% of puzzles with **Stockfish 19 NNUE (`MultiPV=2`)** so every user move is strictly the unique best move, every opponent response is optimal resistance, and post-solution positions are decisively safe with zero counter-checkmates.
  - Enforced strict **4-way board anti-symmetry deduplication** (`scripts/symmetry.mjs`) eliminating all White/Black color-reversed duplicates, horizontally mirrored duplicates, self-symmetric positions, and same-game duplicates.
- **Compact v2 Dictionary-Packed Shard Format (`public/puzzles/` & `assets/puzzles/`):**
  - Packed all 12,201 puzzles across 16 shards into a compact dictionary-indexed format (~84 KB raw per shard, **~680 KB compressed total** across the entire 12,201-puzzle bundle).
- **Alternate Forced Mate-in-2 Validation & Richer Gameplay UX (Web & Android):**
  - Added exact forced Mate-in-2 continuation proving alongside alternate Mate-in-1 acceptance, dynamically generating stubborn defender replies when an alternate forced mate in 2 is played.
  - Added visible wrong-move board preview before snap-back on Web (matching Android), authentic full-move SAN numbering, one-tap **Resume** when scrubbing move history, promotion piece hints, and natural White/Black side alternation.

### Performance
- **Low-End Android & Mobile Web Optimizations:**
  - Offloaded shard JSON decoding & hydration to a background Dart `Isolate` (`Isolate.run`) with interned motif strings so loading shards never drops UI frames.
  - Added single-shard weighted lazy loading for theme filters (decoding 1 shard on demand instead of all 16) and bounded LRU shard caches (max 4 shards in RAM on Android, 6 on Web).
  - Pre-cached `ThemeData` and scoped `MaterialApp` theme listening via `ValueNotifier<ThemeMode>`, isolated the live chessboard inside `RepaintBoundary` without heavy blurred shadows, and pre-synthesized cached 16-bit PCM waveforms in Kotlin `MainActivity.kt`.

## [1.1.0] - 2026-12-18

### Added
- **Tactics Lobby (Web & Android):**
  - Brand-new home lobby with live Elo rank progression (*Apprentice* → *Grandmaster Eye*), daily solving goal tracker, streak & accuracy metrics, weakest-motif spotlight, 3 interactive training mode cards, and one-tap **Quick-Launch Drills** (`Mate in 1`, `Mate in 2`, `Fork`, `Pin`, `Sacrifice`, `Back Rank Mate`, `Skewer`, `Endgame`).
  - Seamless navigation between the scrollable Lobby and the locked, non-scrollable Chess.com-style puzzle board.
- **Official Crystal-King Brand Icon (Transparent Corners + Adaptive Launcher):**
  - Replaced legacy SVG knight icons across Web (`favicon.png`, `favicon-32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-512-maskable.png`), Flutter UI (`assets/images/app_icon.png`), Android adaptive launcher icons (`ic_launcher_foreground.png` + seamless Forest Green gradient `ic_launcher_background.xml`), fallback mipmaps, and cold-start splash screen.
- **Showcase README:**
  - Redesigned `README.md` as a product showcase and architectural build story featuring the official icon, Mermaid dual-platform diagram, live visual color swatches, and direct Play/APK links.

## [1.0.0] - 2026-12-17

### Added
- **Unified Forest Green & Warm Ivory Visual Identity (Web + Android):**
  - Core brand palette: `#236349` (Forest Green), `#4B8062` (Sage Green), `#EDF3E8` (Soft Sage), `#FAFAF7` (Warm Ivory), `#202B27` (Dark Charcoal).
  - Exact Light Mode palette (`#FAFAF7` canvas, `#FFFFFF` cards, `#EDF3E8` soft sage, `#236349` forest green, `#184D38` deep green, `#202B27` charcoal, `#52605A` secondary, `#63716A` muted, `#E2E6DE` border, `#95692D` muted gold, `#FAF3E7` pale gold).
  - Exact Dark Mode palette (`#151C18` canvas, `#1C261F` cards, `#202B23` secondary surface, `#26362A` soft green surface, `#AAD4AD` primary green, `#BCE1B9` light green, `#C4E6C2` hover green, `#EEF3E9` primary text, `#BECABE` secondary, `#A5B4A5` muted, `#344237` border, `#DBBC7B` gold accent).
  - Default **Forest** chessboard (`#EDF3E8` light / `#4B8062` dark, gold last-move highlights) synchronized pixel-for-pixel across Web (`conic-gradient` 8×8 grid) and Android (`SolidColorChessboardBackground`), plus selectable *Walnut*, *Slate*, *Amethyst*, *Marble*, and *Obsidian* boards.
  - Custom Forest Green & Warm Ivory squircle Knight brand icon across Web favicon/manifest, Android adaptive launcher icons, fallback mipmaps, and splash screens.
- **Web App (`https://mohammed-el-baraka.github.io/baraka.chess/`):**
  - React + Vite + TypeScript + Tailwind CSS v4 frontend powered by `chess.js` and `@lichess-org/chessground`.
  - Three training modes: **Rated Adaptive**, **Themes & Rating Filter**, and **Mistakes & Weaknesses**.
  - Opponent setup auto-play, move validation (including alternate forced checkmates and pawn promotion picker Q/R/B/N), progressive 2-step hints, retry, solution step-through (`|< < > >|`), free **Analyze Position** sandbox, synthesized Web Audio effects, Elo/streak/theme stats, and localStorage persistence with JSON export/import backup.
  - Automated GitHub Pages CI/CD deployment via `.github/workflows/deploy.yml`.
- **Android App (`mobile/baraka_chess_app` — `com.barakachess.app`):**
  - Offline-first Flutter (Dart) + Kotlin Material Design 3 app (`minSdk = 24`, `targetSdk = 36`) using `dartchess` and `chessground`.
  - Non-scrollable, Chess.com-style locked-viewport solving layout so piece drags never conflict with page scrolling.
  - Native Kotlin `AudioTrack` sound synthesizer + haptic feedback toggles, bundled offline puzzle shards, optional external shard URL override, JSON progress export/import, and About screen crediting the Lichess Open Database (CC0).
  - Release signing setup via `android/key.properties` (with `.gitignore` protection) and Google Play `.aab` + arm64 `.apk` builds.
- **Puzzle Dataset & Sharding Pipeline (`scripts/`):**
  - 120 verified starter puzzles across 8 rating-band shards (`public/puzzles/` & bundled Android `assets/puzzles/`).
  - Streaming Lichess `.csv` / `.csv.zst` sharder (`scripts/build-puzzles.mjs`) and chess rules verifier (`scripts/verify-dataset.mjs`).

[1.2.0]: https://github.com/mohammed-el-baraka/baraka.chess/releases/tag/v1.2.0
[1.1.0]: https://github.com/mohammed-el-baraka/baraka.chess/releases/tag/v1.1.0
[1.0.0]: https://github.com/mohammed-el-baraka/baraka.chess/releases/tag/v1.0.0
