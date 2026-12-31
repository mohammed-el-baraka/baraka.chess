<div align="center">

<img src="public/icon-512.png" width="136" alt="baraka.chess icon" />

# baraka.chess

### **Sharper calculation. Zero noise. Everywhere you play.**

*An offline-first Chess Tactics & Puzzle Trainer crafted for desktop web and native Android — built with a signature Forest Green & Warm Ivory aesthetic, zero ads, and zero backend overhead.*

<br />

[![Play Web App](https://img.shields.io/badge/▶_Play_Live_Web_App-236349?style=for-the-badge&logo=googlechrome&logoColor=FAFAF7)](https://mohammed-el-baraka.github.io/baraka.chess/)
&nbsp;
[![Download Android APK](https://img.shields.io/badge/Download_Android_APK-151C18?style=for-the-badge&logo=android&logoColor=AAD4AD)](https://github.com/mohammed-el-baraka/baraka.chess/releases/latest)
&nbsp;
[![Release Notes](https://img.shields.io/badge/Changelog-95692D?style=for-the-badge&logo=github&logoColor=FAFAF7)](CHANGELOG.md)

<br />

![Web](https://img.shields.io/badge/Web-React_%2B_TypeScript-236349?style=flat-square)
![Android](https://img.shields.io/badge/Android-Flutter_%2B_Kotlin-4B8062?style=flat-square)
![Offline First](https://img.shields.io/badge/Offline--First-100%25_Client--Side-184D38?style=flat-square)
![No Ads](https://img.shields.io/badge/Zero_Ads_%C2%B7_Zero_Tracking-202B27?style=flat-square)

</div>

---

## Why `baraka.chess`?

Most chess puzzle platforms lock daily puzzles behind paywalls, flood the screen with pop-ups, or break down the moment you lose signal on a train or flight.

**`baraka.chess`** strips everything back to pure tactical flow:

- **A Focused Tactics Lobby** — Track your live Elo rank (*Apprentice* → *Grandmaster Eye*), daily solving goal, active streak, and weakest tactical motifs from one clean home screen.
- **Three Purpose-Built Arenas** — Climb in **Rated Adaptive**, isolate any of **25 tactical motifs** (Forks, Pins, Sacrifices, Smothered Mates, Endgames, Underpromotions) in the **Theme & Rating Lab**, or turn missed positions into muscle memory inside **Mistake Review**.
- **12,201 Stockfish-19-Verified Real-Game Puzzles** — Curated from high-popularity human games in the Lichess Open Database (CC0), independently verified with **Stockfish 19 NNUE (`MultiPV=2`)** for strict single-solution uniqueness and post-line safety, deduplicated across all 4 board symmetries (zero White/Black color-reversed clones), and packed into **~680 KB** of compact v2 shards.
- **Built for Touch & Flow** — A Chess.com-inspired locked mobile viewport keeps piece drags crisp and completely immune to accidental page scrolling, paired with instant tap-to-move, 2-step progressive hints, full solution replay (`|< < > >|`), and a free **Analysis Sandbox**.
- **Private & Portable** — No sign-up walls, no cloud lock-in, no ads. Your rating history, streak, and theme accuracy stay privately on your device and move cleanly between web and Android via one-click JSON backup.

---

## How I Built It

Instead of building a heavy server-rendered app with recurring hosting bills, I engineered **`baraka.chess`** around a **zero-backend, dual-platform architecture** where the web app and native Android app share one unified tactical brain.

```mermaid
flowchart LR
    DB["Lichess Open Database (CC0)"] --> Pipe["Streaming Sharding Pipeline"]
    Pipe --> Shards["Compact Rating-Band JSON Shards"]
    Shards --> Web["Web App\nReact · TypeScript · chess.js · Chessground\n(GitHub Pages)"]
    Shards --> Mobile["Android App\nFlutter · Kotlin · dartchess · Chessground\n(Offline Bundled + Optional CDN)"]
    Web <--> Backup["Portable JSON Progress Backup"]
    Mobile <--> Backup
```

### 1. Zero-Backend Rating-Band Shards
A raw chess puzzle database can easily exceed hundreds of megabytes — far too heavy for fast mobile loads or static hosting. To solve this, I built a streaming ingestion pipeline that filters high-popularity tactics and slices them into compact **rating-band JSON shards** indexed by a lightweight manifest. Both platforms load only the exact Elo bracket needed on demand, keeping startup instantaneous and making full offline play effortless.

### 2. True Cross-Platform Parity (Web + Native Android)
Rather than wrapping a website in a sluggish WebView, I built two native experiences that speak the exact same language:
- **Web (`GitHub Pages`):** React, TypeScript, Tailwind CSS, `chess.js`, and `@lichess-org/chessground` with automatic CI/CD deployment.
- **Android (`com.barakachess.app`):** Native Flutter (Material Design 3, `targetSdk 36`) paired with Kotlin, `dartchess`, and `chessground`.

Both clients run identical **Glicko-inspired Elo math**, automatic opponent setup moves, **alternate forced-checkmate acceptance** (if you find a different Mate in 1, you earn full credit), and exact pawn **underpromotion validation**.

### 3. Real-Time Synthesized Soundscapes (Zero Audio Bloat)
Instead of bundling megabytes of MP3 sound packs, every move, capture, check, blunder, and victory chord is synthesized mathematically in real time:
- **Browser:** Procedural oscillators & filters via the **Web Audio API**.
- **Android:** Low-latency native **Kotlin `AudioTrack` PCM synthesis** invoked over a Flutter platform channel, paired with subtle haptic cues.

### 4. Ergonomics & Tactile Craft
Dragging pieces vertically on mobile browsers or scrollable layouts is a classic UX trap. On Android, the Lobby scrolls smoothly through your rank, stats, and quick-launch drills, while entering a puzzle switches to a **locked, non-scrollable board arena** modeled after top tournament apps. On Web, CSS `conic-gradient` board tiles match Flutter's native canvas renderer square-for-square so the default **Forest** board looks identical everywhere.

---

## Visual Identity — Forest Green & Warm Ivory

Designed around deep botanical greens, warm paper tones, and muted brass accents to keep long calculation sessions calm on the eyes in both Dark and Light mode.

<div align="center">

| Core Brand Identity | Light Mode | Dark Mode |
| :--- | :--- | :--- |
| ![#236349](https://img.shields.io/badge/Forest_Green-%23236349-236349?style=flat-square) | ![#FAFAF7](https://img.shields.io/badge/Warm_Ivory-%23FAFAF7-FAFAF7?style=flat-square) | ![#151C18](https://img.shields.io/badge/Deep_Forest-%23151C18-151C18?style=flat-square) |
| ![#4B8062](https://img.shields.io/badge/Sage_Green-%234B8062-4B8062?style=flat-square) | ![#FFFFFF](https://img.shields.io/badge/Pure_White-%23FFFFFF-FFFFFF?style=flat-square) | ![#1C261F](https://img.shields.io/badge/Card_Surface-%231C261F-1C261F?style=flat-square) |
| ![#EDF3E8](https://img.shields.io/badge/Soft_Sage-%23EDF3E8-EDF3E8?style=flat-square) | ![#184D38](https://img.shields.io/badge/Deep_Green-%23184D38-184D38?style=flat-square) | ![#AAD4AD](https://img.shields.io/badge/Primary_Green-%23AAD4AD-AAD4AD?style=flat-square) |
| ![#FAFAF7](https://img.shields.io/badge/Warm_Ivory-%23FAFAF7-FAFAF7?style=flat-square) | ![#95692D](https://img.shields.io/badge/Muted_Gold-%2395692D-95692D?style=flat-square) | ![#DBBC7B](https://img.shields.io/badge/Gold_Accent-%23DBBC7B-DBBC7B?style=flat-square) |
| ![#202B27](https://img.shields.io/badge/Dark_Charcoal-%23202B27-202B27?style=flat-square) | ![#E2E6DE](https://img.shields.io/badge/Subtle_Border-%23E2E6DE-E2E6DE?style=flat-square) | ![#26362A](https://img.shields.io/badge/Soft_Surface-%2326362A-26362A?style=flat-square) |

</div>

*Default **Forest** board (`#EDF3E8` / `#4B8062` with gold last-move highlights) plus **Walnut**, **Slate**, **Amethyst**, **Marble**, and **Obsidian** available anytime in Settings.*

---

<div align="center">

### Ready to sharpen your vision?

[**Play on the Web →**](https://mohammed-el-baraka.github.io/baraka.chess/) &nbsp;·&nbsp; [**Download Android APK →**](https://github.com/mohammed-el-baraka/baraka.chess/releases/latest) &nbsp;·&nbsp; [**View Changelog →**](CHANGELOG.md)

<br />

<sub>Puzzle data formatted for the <a href="https://database.lichess.org/#puzzles">Lichess Open Puzzle Database (CC0)</a>. Crafted by <a href="https://github.com/mohammed-el-baraka">Mohammed El Baraka</a>.</sub>

</div>
