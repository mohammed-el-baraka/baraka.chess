# baraka.chess (Android — Flutter + Kotlin)

Offline-first Material Design 3 (**Forest Green `#236349` & Warm Ivory `#FAFAF7`**) Chess Tactics & Puzzle Trainer for Android (`com.barakachess.app`, `minSdk = 24`, `targetSdk = 36`).

- **Web companion:** https://mohammed-el-baraka.github.io/baraka.chess/
- **Releases & APK:** https://github.com/mohammed-el-baraka/baraka.chess/releases
- **Puzzle format:** Open Lichess Puzzle Database (CC0 Public Domain)

## Commands

```bash
flutter pub get
flutter analyze
flutter test
flutter build apk --release --target-platform android-arm64
flutter build appbundle --release
```

## Release Signing

Copy `android/key.properties.example` to `android/key.properties` (gitignored) and populate your upload keystore path and credentials before running `flutter build appbundle --release` for Google Play Console upload.
