import 'dart:async';
import 'package:flutter/foundation.dart';
import 'package:google_mobile_ads/google_mobile_ads.dart';

/// Policy-compliant, non-intrusive Google AdMob manager for Barkok Chess.
///
/// AdMob Policy Safeguards Enforced:
///  1. Production vs Debug Separation: Serves real production Ad Unit IDs ONLY in
///     `kReleaseMode` builds; debug/profile builds automatically use Google's official
///     test Ad Unit IDs so local development never risks invalid self-traffic.
///  2. Natural User-Initiated Breaks Only: Tracks DISTINCT missed puzzle IDs
///     (`mistakesThreshold = 3`) and displays interstitials ONLY when the user explicitly
///     taps Next/Skip between puzzles — never on app launch, app exit, mid-move, or
///     from an automatic background timer.
///  3. Frequency Cooldown: Enforces a minimum 60-second cooldown between interstitials.
///  4. Clear Opt-In Rewarded Video: Rewarded ad (`24h Ad-Free Shield`) is 100% voluntary,
///     user-initiated, loads on demand if needed, and grants the reward exclusively via
///     the SDK's `onUserEarnedReward` callback.
///  5. Audio & Offline Respect: Syncs `MobileAds.instance.setAppMuted` with the player's
///     in-app sound setting and degrades to a zero-latency no-op when offline.
class BarkokAdService {
  BarkokAdService({this.enablePlatformAds = true});

  final bool enablePlatformAds;

  static const int mistakesThreshold = 3;
  static const Duration minInterstitialCooldown = Duration(seconds: 60);

  // Production AdMob Ad Unit IDs (Barkok Chess: Puzzles & Coach)
  static const String kProdInterstitialId =
      'ca-app-pub-6551414861703332/3368328817';
  static const String kProdRewardedId =
      'ca-app-pub-6551414861703332/1490684097';

  // Official Google Mobile Ads SDK Test Ad Unit IDs (used automatically in debug builds)
  static const String kTestInterstitialId =
      'ca-app-pub-3940256099942544/1033173712';
  static const String kTestRewardedId =
      'ca-app-pub-3940256099942544/5224354917';

  static const String _envInterstitialId =
      String.fromEnvironment('ADMOB_INTERSTITIAL_ID');
  static const String _envRewardedId =
      String.fromEnvironment('ADMOB_REWARDED_ID');

  static String get interstitialAdUnitId {
    if (_envInterstitialId.isNotEmpty) return _envInterstitialId;
    return kReleaseMode ? kProdInterstitialId : kTestInterstitialId;
  }

  static String get rewardedAdUnitId {
    if (_envRewardedId.isNotEmpty) return _envRewardedId;
    return kReleaseMode ? kProdRewardedId : kTestRewardedId;
  }

  bool _initialized = false;
  bool _appMuted = false;
  InterstitialAd? _interstitialAd;
  RewardedAd? _rewardedAd;
  bool _loadingInterstitial = false;
  bool _loadingRewarded = false;
  Completer<RewardedAd?>? _rewardedLoadCompleter;
  DateTime? _lastInterstitialShownAt;

  final Set<String> _distinctMistakePuzzleIds = <String>{};

  int get distinctMistakeCount => _distinctMistakePuzzleIds.length;
  int get mistakesRemainingUntilAd =>
      (mistakesThreshold - _distinctMistakePuzzleIds.length)
          .clamp(0, mistakesThreshold);
  bool get isRewardedReady => _rewardedAd != null;

  bool get _canRunMobileAds =>
      enablePlatformAds &&
      !kIsWeb &&
      defaultTargetPlatform == TargetPlatform.android;

  bool isInterstitialDue({required bool isAdFreeActive}) {
    if (isAdFreeActive) return false;
    return _distinctMistakePuzzleIds.length >= mistakesThreshold;
  }

  Future<void> init() async {
    if (_initialized || !_canRunMobileAds) return;
    try {
      await MobileAds.instance.initialize();
      await MobileAds.instance.setAppMuted(_appMuted);
      _initialized = true;
      _preloadInterstitial();
      _preloadRewarded();
    } catch (_) {
      // Offline or test environment — silently continue
    }
  }

  Future<void> setAppSoundMuted(bool muted) async {
    _appMuted = muted;
    if (!_initialized || !_canRunMobileAds) return;
    try {
      await MobileAds.instance.setAppMuted(muted);
    } catch (_) {
      // Ignore platform errors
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
    if (!_initialized || _loadingInterstitial || _interstitialAd != null) {
      return;
    }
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
    final completer = Completer<RewardedAd?>();
    _rewardedLoadCompleter = completer;
    try {
      RewardedAd.load(
        adUnitId: rewardedAdUnitId,
        request: const AdRequest(),
        rewardedAdLoadCallback: RewardedAdLoadCallback(
          onAdLoaded: (ad) {
            _loadingRewarded = false;
            _rewardedAd = ad;
            if (!completer.isCompleted) completer.complete(ad);
          },
          onAdFailedToLoad: (_) {
            _loadingRewarded = false;
            _rewardedAd = null;
            if (!completer.isCompleted) completer.complete(null);
          },
        ),
      );
    } catch (_) {
      _loadingRewarded = false;
      if (!completer.isCompleted) completer.complete(null);
    }
  }

  /// Called ONLY on user-initiated puzzle transitions (Next / Skip) — never mid-move.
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

    final now = DateTime.now();
    if (_lastInterstitialShownAt != null &&
        now.difference(_lastInterstitialShownAt!) < minInterstitialCooldown) {
      return false;
    }

    // Reset mistake counter once threshold triggers so offline players aren't queued forever
    _distinctMistakePuzzleIds.clear();

    final ad = _interstitialAd;
    if (ad == null || !_canRunMobileAds) {
      _preloadInterstitial();
      return false;
    }

    _interstitialAd = null;
    final completer = Completer<bool>();

    ad.fullScreenContentCallback = FullScreenContentCallback(
      onAdShowedFullScreenContent: (_) {
        _lastInterstitialShownAt = DateTime.now();
      },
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
      await ad.setImmersiveMode(true);
      await ad.show();
      return await completer.future.timeout(
        const Duration(seconds: 35),
        onTimeout: () => false,
      );
    } catch (_) {
      ad.dispose();
      _preloadInterstitial();
      return false;
    }
  }

  /// Voluntary user-initiated rewarded video: Watch 1 video ad -> unlock 24h Ad-Free Shield.
  Future<bool> showRewardedFor24hAdFree() async {
    if (!_canRunMobileAds) return false;
    if (!_initialized) {
      await init();
    }

    var ad = _rewardedAd;
    if (ad == null) {
      _preloadRewarded();
      final pending = _rewardedLoadCompleter;
      if (pending != null) {
        ad = await pending.future.timeout(
          const Duration(seconds: 7),
          onTimeout: () => null,
        );
      }
    }

    if (ad == null) {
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
      await ad.setImmersiveMode(true);
      await ad.show(
        onUserEarnedReward: (AdWithoutView _, RewardItem _) {
          earnedReward = true;
          _distinctMistakePuzzleIds.clear();
        },
      );
      return await completer.future.timeout(
        const Duration(seconds: 60),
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
