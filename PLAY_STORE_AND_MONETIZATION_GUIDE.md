# Barkok Chess — Google Play Store Launch, AdMob Setup & Monetization Playbook

Everything in **Barkok Chess (`v2.0.0`, package `com.barkokchess.app`)** is engineered and pre-wired for Google Play Store release — including **12,201 Stockfish-19-verified puzzles**, **Coach Barkok** in-puzzle lessons, **English / French / Arabic (RTL)** support, **Duolingo-style 3-puzzle daily local notifications**, **3-distinct-mistake AdMob interstitials**, and a **voluntary 24h Ad-Free Rewarded Shield**.

Follow the exact steps below in order to publish on Google Play and switch from Google Test Ads to live AdMob revenue.

---

## Step 1 — Set Up Google AdMob & Replace the 3 Test IDs (5 Minutes)

Right now, the project uses **Google's official safe test AdMob IDs** so testing on your own phone never triggers an AdMob "invalid self-click" suspension. Before uploading your production `.aab` to Google Play:

1. Go to **https://admob.google.com/** and sign in.
2. Click **Apps → Add App**:
   - Platform: **Android**
   - Is the app listed on a supported app store? Select **No** (you will link it to Play Store once published).
   - App name: **`Barkok Chess: Puzzles & Coach`**
   - Copy your **AdMob App ID** (looks like `ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY` — note the `~` tilde!).
3. Inside that app in AdMob, click **Ad units → Add ad unit** and create **two** units:
   - **Unit 1 — Interstitial** (named `3_Mistakes_Interstitial`) → copy its Ad Unit ID (`ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ` — note the `/` slash!).
   - **Unit 2 — Rewarded** (named `24h_AdFree_Shield_Rewarded`, reward amount `1`, item `24h_shield`) → copy its Ad Unit ID (`ca-app-pub-XXXXXXXXXXXXXXXX/WWWWWWWWWW`).
4. Paste your **AdMob App ID** into [`mobile/baraka_chess_app/android/app/src/main/AndroidManifest.xml`](mobile/baraka_chess_app/android/app/src/main/AndroidManifest.xml):
   ```xml
   <meta-data
       android:name="com.google.android.gms.ads.APPLICATION_ID"
       android:value="ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY" />
   ```
5. Pass your **two Ad Unit IDs** at build time via `--dart-define` (or paste them directly as `defaultValue` in [`mobile/baraka_chess_app/lib/services/ad_service.dart`](mobile/baraka_chess_app/lib/services/ad_service.dart)):
   ```bash
   cd mobile/baraka_chess_app
   flutter build appbundle --release --tree-shake-icons \
     --dart-define=ADMOB_INTERSTITIAL_ID=ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ \
     --dart-define=ADMOB_REWARDED_ID=ca-app-pub-XXXXXXXXXXXXXXXX/WWWWWWWWWW
   ```
6. **Verify `app-ads.txt` (Crucial for 100% Ad Revenue!):**
   - In AdMob → **Apps → View all apps → app-ads.txt**, copy your 1-line snippet:
     ```text
     google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0
     ```
   - Save that exact line as `app-ads.txt` in your root GitHub Pages repository (`mohammed-el-baraka.github.io/app-ads.txt`) and set **`https://mohammed-el-baraka.github.io`** as your **Developer Website** in Google Play Console → **Store settings**. AdMob automatically crawls `https://<developer-domain>/app-ads.txt` within 24 hours.

---

## Step 2 — Generate Your Upload Signing Keystore (One Time Only)

Google Play requires your `.aab` bundle to be signed with a private upload keystore. **Back up this `.jks` file and password in a safe place (Google Drive / password manager)!**

1. Run this command once inside `mobile/baraka_chess_app/android/`:
   ```bash
   cd mobile/baraka_chess_app/android
   keytool -genkey -v \
     -keystore upload-keystore.jks \
     -storetype JKS \
     -keyalg RSA \
     -keysize 2048 \
     -validity 10000 \
     -alias upload
   ```
2. Create `mobile/baraka_chess_app/android/key.properties` (already protected in `.gitignore` so it is never pushed to GitHub!):
   ```properties
   storePassword=YOUR_CHOSEN_PASSWORD
   keyPassword=YOUR_CHOSEN_PASSWORD
   keyAlias=upload
   storeFile=upload-keystore.jks
   ```
3. Build the signed Google Play Android App Bundle (`.aab`):
   ```bash
   cd mobile/baraka_chess_app
   flutter build appbundle --release --tree-shake-icons \
     --dart-define=ADMOB_INTERSTITIAL_ID=ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ \
     --dart-define=ADMOB_REWARDED_ID=ca-app-pub-XXXXXXXXXXXXXXXX/WWWWWWWWWW
   ```
   Your Play Store upload file will be at:
   `mobile/baraka_chess_app/build/app/outputs/bundle/release/app-release.aab`

---

## Step 3 — Google Play Console Creation & Policy Questionnaire Answers

1. Go to **https://play.google.com/console** ($25 one-time developer registration if not already registered).
2. Click **Create app**:
   - **App name:** `Barkok Chess: Puzzles & Coach`
   - **Default language:** `English (United States) – en-US`
   - **App or game:** `Game` (Category: **Board** or **Puzzle**)
   - **Free or paid:** `Free`
3. Under **Monitor and improve → Policy and programs → App content**, complete each required section with these exact answers:
   - **Privacy Policy URL:**
     `https://mohammed-el-baraka.github.io/barkok-chess/privacy-policy.html` *(already live via GitHub Pages!)*
   - **App access:** *"All functionality is available without special access"* (zero login wall!).
   - **Ads:** *"Yes, my app contains ads."*
   - **Content ratings (IARC):** Category *Game* → **No** violence, sexuality, gambling, profanity, user-to-user chat, or cash prizes → receives **Everyone / PEGI 3 / USK 0**.
   - **Target audience and content:** Select **13–15, 16–17, 18 and over** (recommended: **do NOT target under-13 "Designed for Families"** on v1 if using standard AdMob interstitials, otherwise Google imposes strict Families Ad SDK certification rules).
   - **Government apps / Financial features / Health:** **No** to all.
   - **Advertising ID:** **Yes** → Purpose: *Advertising or marketing* and *Analytics / Fraud prevention* (standard for Google AdMob).
   - **Data safety form (for Google AdMob SDK):**
     - *Does your app collect or share any of the required user data types?* → **Yes**
     - *Is all of the user data collected by your app encrypted in transit?* → **Yes**
     - *Do you provide a way for users to request that their data be deleted?* → Choose *"No, the app does not allow users to create an account; collected identifiers are ephemeral/device-resettable via Android Advertising ID settings."*
     - Check **Device or other IDs** (Collected & Shared, Ephemeral: No, Required: Yes → Purpose: *Advertising or marketing, Analytics, Fraud prevention*), **Approximate location** (IP-based coarse region by AdMob → *Advertising or marketing, Fraud prevention*), and **App interactions / Diagnostics** (Ad impressions & crash diagnostics → *Analytics, Advertising*).

---

## Step 4 — Ready-to-Paste Trilingual ASO Store Listings (EN · FR · AR)

Adding **English**, **French (`fr-FR`)**, and **Arabic (`ar`)** translations in **Grow users → Store presence → Main store listing → Manage translations** triples your organic search visibility across North America, Europe, and MENA!

### 1. English (`en-US`)
- **App name (29/30 chars):** `Barkok Chess: Puzzles & Coach`
- **Short description (79/80 chars):** `12,000+ offline chess tactics with Coach Barkok step-by-step lessons & Elo rank`
- **Full description:**
  > Train sharper chess calculation anywhere — 100% offline — with **Coach Barkok**!
  >
  > Most chess puzzle apps just flash "Wrong" without explaining why, repeat mirror-flipped positions, or lock daily training behind expensive subscriptions. **Barkok Chess** gives you **12,201 Stockfish-verified real-game chess puzzles** with an interactive tactical coach that teaches you the *idea* behind every move.
  >
  > **WHY PLAYERS LOVE BARKOK CHESS**
  > • **Learn Inside Every Puzzle:** Coach Barkok doesn't just dump solutions — get tactical radar clues before you move, clear explanations when a move blunders into counterplay, and a concise Tactical Takeaway after every puzzle.
  > • **12,201 Verified Real-Game Tactics:** Curated from authentic human games (600 to 2650+ Elo) and verified with Stockfish 19 so every puzzle has one clean, unambiguous winning line — zero symmetric or color-flipped filler.
  > • **100% Offline & Ultra-Lightweight:** Plays instantaneously on flights, commutes, and budget Android devices with zero lag and tiny storage usage.
  > • **3 Focused Training Modes:** Climb ranks from *Apprentice* to *Grandmaster Eye* in **Rated Adaptive**, isolate any of **25 Tactical Motifs** (Forks, Pins, Skewers, Sacrifices, Back-Rank Mates, Smothered Mates, Underpromotions, Endgames) in the **Theme Lab**, or master missed positions in **Mistake Review**.
  > • **Custom Boards & Live Piece Styles:** Personalize your board with 6 calm palettes (Forest, Walnut, Slate, Amethyst, Marble, Obsidian) and 6 crisp chess piece sets.
  > • **Daily 3-Puzzle Habit:** Smart daily reminders from Coach Barkok help you build an unstoppable tactical streak in just 3 minutes a day.
  > • **Trilingual:** Full support for English, French, and Arabic (RTL).

### 2. French (`fr-FR`)
- **App name (29/30 chars):** `Barkok Échecs: Tactique Coach`
- **Short description (78/80 chars):** `12 200+ problèmes d'échecs hors-ligne expliqués pas à pas avec Coach Barkok !`
- **Full description:**
  > Progressez vraiment en tactique aux échecs — même hors connexion — avec **Coach Barkok** !
  >
  > • **Un vrai coach dans chaque problème :** Barkok vous guide avec des indices tactiques progressifs, vous explique *pourquoi* un mauvais coup échoue, et résume la leçon à retenir après chaque combinaison.
  > • **12 201 problèmes réels vérifiés par Stockfish 19 :** Extraits de vraies parties (600 à 2650+ Elo), sans positions symétriques artificielles ni solutions ambiguës.
  > • **3 Modes d'entraînement :** Classé Adaptatif (Elo en direct), Labo de 25 Thèmes (Fourchette, Clouage, Enfilade, Sacrifice, Mat du couloir, Mat étouffé, Sous-promotion, Finales) et Révision des Erreurs.
  > • **Ultra-fluide & 100 % Hors-ligne :** Conçu pour fonctionner instantanément sur tous les téléphones Android, avec 6 échiquiers et 6 styles de pièces.
  > • **Disponible en Français, Anglais et Arabe.**

### 3. Arabic (`ar`)
- **App name (28/30 chars):** `شطرنج برقوق: ألغاز ومدرب ذكي`
- **Short description (76/80 chars):** `+12,200 لغز شطرنج بدون إنترنت مع شرح المدرب برقوق لكل فكرة تكتيكية خطوة بخطوة`
- **Full description:**
  > طوّر قوتك التكتيكية وحساباتك في الشطرنج في أي وقت وبدون إنترنت مع **المدرب برقوق**!
  >
  > • **تعلّم الفكرة داخل كل لغز:** المدرب برقوق لا يعطيك الحل الجاف فقط، بل يوجّهك برادار تكتيكي ذكي، ويشرح لك سبب خطورة النقلات الخاطئة، ويقدّم لك القاعدة التكتيكية المستفادة بعد كل لغز.
  > • **12,201 لغز حقيقي مفحوص بمحرك Stockfish 19:** ألغاز منتقاة من مباريات حقيقية من مستوى 600 حتى 2650+ بدون أي تكرار متماثل أو حلول غامضة.
  > • **3 أوضاع تدريب متكاملة:** التدريب المصنّف الذكي، مختبر الأنماط (25 نمطاً تشمل الشوكة، الربط، السيخ، التضحية، مات الصف الأخير، مات الخنق، والترقية الفرعية)، ومراجعة الأخطاء.
  > • **خفيف وسريع جداً على جميع أجهزة أندرويد:** يعمل بالكامل بدون إنترنت مع 6 ألوان رقعة مريحة للعين و6 أشكال احترافية لقطع الشطرنج ودعم كامل للغة العربية والفرنسية والإنجليزية.

---

## Step 5 — Store Graphics Needed Before Clicking "Roll Out"

Inside Play Console → **Main store listing**, upload:
1. **App icon (512 × 512 PNG):** Already ready at [`public/icon-512.png`](public/icon-512.png)!
2. **Feature graphic (1024 × 500 PNG):** Forest Green `#151C18` → `#236349` banner showing Barkok + `"12,201 Chess Tactics · Offline Coach"`.
3. **4–6 Phone Screenshots (1080 × 1920 or actual phone screenshots):**
   - Screenshot 1: Lobby showing Rank, Elo, and Quick-Launch Drills.
   - Screenshot 2: Solving a sacrifice puzzle with Coach Barkok's live hint bubble & green arrow.
   - Screenshot 3: Post-solve **Barkok's Lesson** sheet showing the tactical explanation & takeaway.
   - Screenshot 4: Visual Board & Chess Piece preview menu.
   - Screenshot 5: Arabic RTL or French localized view.

> **Note on New Personal Google Play Accounts:** Personal developer accounts created after Nov 2023 must run a **14-day Closed Test with 12+ opted-in testers** before unlocking **Production** access. Upload `app-release.aab` to **Testing → Closed testing**, invite 12 friends/family emails via the opt-in link so they solve 3 puzzles/day with Barkok's notifications, and after 14 days click **Apply for Production**!

---

## Smarter Monetization Strategy (Higher Revenue + 4.8★ Reviews)

Your **3-distinct-mistake interstitial rule** is already much smarter than standard apps because players on a winning streak experience **zero interruptions**, and frustrated players retrying the *same* puzzle aren't spammed. Here are the **4 highest-ROI upgrades** we designed & recommend scaling next:

1. **Voluntary Rewarded Video → "24-Hour Ad-Free Shield" (Already Built In Settings!)**
   - Rewarded video ads pay **3× to 5× higher eCPM** than interstitials on AdMob, and users *thank* you for letting them watch **one** 15–30s clip on their own terms to unlock 24 hours of uninterrupted training!
2. **Rewarded "Streak Freeze" & "Barkok Deep Hint"**
   - Just like Duolingo: if a player with a 15+ puzzle streak makes a blunder in Rated mode, offer a one-time **"Save Streak (Watch Short Ad)"** button before resetting their streak to 0! Conversion rates on streak-saves regularly exceed **35–45%**.
3. **One-Time $2.99–$3.99 "Barkok Pro" In-App Purchase (`in_app_purchase`)**
   - Chess players dislike $14/month subscriptions for puzzle trainers, whereas impulse buys at **$2.99 one-time** ("Remove Ads Forever + Golden Grandmaster Barkok Skin + Unlimited Offline Endgame Packs") convert extraordinarily well and boost Play Store ranking metrics.
4. **Native Banner on the Stats / Post-Session Summary Only (Never Near the Board!)**
   - Never put a banner ad next to the chessboard (accidental drag clicks hurt user reviews and trigger AdMob invalid-click filters). Keeping the board 100% clean preserves retention.

---

## High-Impact Suggestions for Next Version (`v2.1`)

1. **"Daily Barkok 3" Global Challenge + Wordle-Style Share Card:**
   - Deterministically pick 3 escalating puzzles every calendar day (Easy ~1000, Medium ~1500, Hard ~2000) using the date seed — 100% offline, identical for every player worldwide! Let users share a text emoji card (`Barkok Chess #142 ♟️ 🟢🟢🟡 3/3`) on WhatsApp/X for free viral organic installs!
2. **Woodpecker Method Spaced-Repetition Packs:**
   - Let players lock a custom set of 100 puzzles and cycle through them in 7 faster and faster passes (tracking cycle time) — chess improvers *love* the Woodpecker Method and almost no free Android app offers it cleanly.
3. **3-Minute "Barkok Blitz" Puzzle Survival Mode:**
   - 3 minutes on the clock, 3 strikes allowed, escalating Elo from 700 → 2500+ with instant Barkok combo sound effects and personal high-score badges.
4. **Curated Opening Trap Courses with Barkok:**
   - Group opening puzzles (`Sicilian_Defense`, `French_Defense`, `Italian_Game`, `Queens_Gambit`, `Caro-Kann`) into mini 15-puzzle "Opening Trap" chapters so players can drill traps in their own repertoire!
