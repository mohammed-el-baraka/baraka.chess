import 'dart:async';
import 'package:flutter/foundation.dart';
import 'package:google_mobile_ads/google_mobile_ads.dart';

/// Non-intrusive AdMob manager for Barkok Chess.
///
/// Rules:
///  1. Tracks DISTINCT puzzle IDs where the player made a mistake (`mistakesThreshold = 3`).
///     Multiple mistakes on the SAME puzzle only count as 1, never spamming the player.
///  2. Only displays an interstitial AFTER a puzzle concludes when transitioning to the
///     next puzzle — never mid-calculation or mid-drag (Play Store Ads Policy compliant).
///  3. 100% offline-safe: if the user has no internet, ad loading fails silently and
///     gameplay continues instantaneously with zero waiting.
///  4. Supports an optional Rewarded Video ("Watch 1 short ad -> 24h Ad-Free Shield").
class BarkokAdService {
  BarkokAdService({this.enablePlatformAds = true});

  final bool enablePlatformAds;

  static const int mistakesThreshold = 3;

  // Defaults to Google's official test Ad Unit IDs so development & review builds
  // never risk AdMob invalid-traffic flags. Override via --dart-define or replace
  // before production Play Store upload (see PLAY_STORE_AND_MONETIZATION_GUIDE.md).
  static const String interstitialAdUnitId = String.fromEnvironment(
    'ADMOB_INTERSTITIAL_ID',
    defaultValue: 'ca-app-pub-3940256099942544/1033173712',
  );

  static const String rewardedAdUnitId = String.fromEnvironment(
    'ADMOB_REWARDED_ID',
    defaultValue: 'ca-app-pub-3940256099942544/5224354917',
  );

  bool _initialized = false;
  InterstitialAd? _interstitialAd;
  RewardedAd? _rewardedAd;
  bool _loadingInterstitial = false;
  bool _loadingRewarded = false;

  final Set<String> _distinctMistakePuzzleIds = <String>{};

  int get distinctMistakeCount => _distinctMistakePuzzleIds.length;
  int get mistakesRemainingUntilAd =>
      (mistakesThreshold - _distinctMistakePuzzleIds.length).clamp(0, mistakesThreshold);
  bool get isRewardedReady => _rewardedAd != null;

  bool get _canRunMobileAds =>
      enablePlatformAds &&
      !kIsWeb &&
      defaultTargetPlatform == TargetPlatform.android;

  Future<void> init() async {
    if (_initialized || !_canRunMobileAds) return;
    try {
      await MobileAds.instance.initialize();
      _initialized = true;
      _preloadInterstitial();
      _preloadRewarded();
    } catch (_) {
      // Offline or test environment — silently continue
    }
  }

  void recordPuzzleMistake(String puzzleId, {required bool isAdFreeActive}) {
    if (isAdFreeActive) {
      _distinctMistakePuzzleIds.clear();
      return;
    }
    _distinctMistakePuzzleIds.add(puzzleId);
    if (_initialized && _interstitialAd == null) {
      _preloadInterstitial();
    }
  }

  void _preloadInterstitial() {
    if (!_initialized || _loadingInterstitial || _interstitialAd != null) return;
    _loadingInterstitial = true;
    try {
      InterstitialAd.load(
        adUnitId: interstitialAdUnitId,
        request: const AdRequest(),
        adLoadCallback: InterstitialAdLoadCallback(
          onAdLoaded: (ad) {
            _loadingInterstitial = false;
            _interstitialAd = ad;
          },
          onAdFailedToLoad: (_) {
            _loadingInterstitial = false;
            _interstitialAd = null;
          },
        ),
      );
    } catch (_) {
      _loadingInterstitial = false;
    }
  }

  void _preloadRewarded() {
    if (!_initialized || _loadingRewarded || _rewardedAd != null) return;
    _loadingRewarded = true;
    try {
      RewardedAd.load(
        adUnitId: rewardedAdUnitId,
        request: const AdRequest(),
        rewardedAdLoadCallback: RewardedAdLoadCallback(
          onAdLoaded: (ad) {
            _loadingRewarded = false;
            _rewardedAd = ad;
          },
          onAdFailedToLoad: (_) {
            _loadingRewarded = false;
            _rewardedAd = null;
          },
        ),
      );
    } catch (_) {
      _loadingRewarded = false;
    }
  }

  /// Called ONLY between puzzles (on Next/Skip) so gameplay is never interrupted mid-move.
  Future<bool> maybeShowInterstitialBetweenPuzzles({
    required bool isAdFreeActive,
  }) async {
    if (isAdFreeActive) {
      _distinctMistakePuzzleIds.clear();
      return false;
    }
    if (_distinctMistakePuzzleIds.length < mistakesThreshold) {
      return false;
    }

    // Reset counter once threshold triggers so offline users aren't queued forever
    _distinctMistakePuzzleIds.clear();

    final ad = _interstitialAd;
    if (ad == null || !_canRunMobileAds) {
      _preloadInterstitial();
      return false;
    }

    _interstitialAd = null;
    final completer = Completer<bool>();

    ad.fullScreenContentCallback = FullScreenContentCallback(
      onAdDismissedFullScreenContent: (ad) {
        ad.dispose();
        _preloadInterstitial();
        if (!completer.isCompleted) completer.complete(true);
      },
      onAdFailedToShowFullScreenContent: (ad, _) {
        ad.dispose();
        _preloadInterstitial();
        if (!completer.isCompleted) completer.complete(false);
      },
    );

    try {
      await ad.show();
      return await completer.future.timeout(
        const Duration(seconds: 30),
        onTimeout: () => false,
      );
    } catch (_) {
      ad.dispose();
      _preloadInterstitial();
      return false;
    }
  }

  /// Voluntary rewarded video: Watch 1 short clip -> unlock 24h Ad-Free Shield!
  Future<bool> showRewardedFor24hAdFree() async {
    final ad = _rewardedAd;
    if (ad == null || !_canRunMobileAds) {
      _preloadRewarded();
      return false;
    }

    _rewardedAd = null;
    var earnedReward = false;
    final completer = Completer<bool>();

    ad.fullScreenContentCallback = FullScreenContentCallback(
      onAdDismissedFullScreenContent: (ad) {
        ad.dispose();
        _preloadRewarded();
        if (!completer.isCompleted) completer.complete(earnedReward);
      },
      onAdFailedToShowFullScreenContent: (ad, _) {
        ad.dispose();
        _preloadRewarded();
        if (!completer.isCompleted) completer.complete(false);
      },
    );

    try {
      await ad.show(
        onUserEarnedReward: (_, _) {
          earnedReward = true;
          _distinctMistakePuzzleIds.clear();
        },
      );
      return await completer.future.timeout(
        const Duration(seconds: 45),
        onTimeout: () => earnedReward,
      );
    } catch (_) {
      ad.dispose();
      _preloadRewarded();
      return false;
    }
  }

  void dispose() {
    _interstitialAd?.dispose();
    _rewardedAd?.dispose();
    _interstitialAd = null;
    _rewardedAd = null;
  }
}
