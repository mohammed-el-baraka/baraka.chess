# baraka.chess (Android — Flutter + Kotlin)

Offline-first Material Design 3 (`#A78BFA` Amethyst) Chess Tactics & Puzzle Trainer for Android (`com.barakachess.app`, `minSdk = 24`, `targetSdk = 36`).

- **Web companion:** https://mohammed-el-baraka.github.io/baraka.chess/
- **Puzzle format:** Open Lichess Puzzle Database (CC0 Public Domain)

## Commands

```bash
flutter pub get
flutter analyze
flutter test
flutter build appbundle --release
```

## Release Signing

Copy `android/key.properties.example` to `android/key.properties` (gitignored) and populate your upload keystore path and credentials before running `flutter build appbundle --release` for Google Play Console upload.
