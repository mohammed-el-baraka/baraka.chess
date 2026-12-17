import 'package:flutter/services.dart';

enum ChessSoundEffect { setup, move, capture, check, promote, solved, error }

class SoundHapticsService {
  static const MethodChannel _channel =
      MethodChannel('com.barakachess.app/audio');

  bool soundEnabled = true;
  bool hapticsEnabled = true;

  void play(ChessSoundEffect effect) {
    if (hapticsEnabled) {
      switch (effect) {
        case ChessSoundEffect.setup:
        case ChessSoundEffect.move:
          HapticFeedback.selectionClick();
        case ChessSoundEffect.capture:
        case ChessSoundEffect.promote:
          HapticFeedback.lightImpact();
        case ChessSoundEffect.check:
        case ChessSoundEffect.solved:
          HapticFeedback.mediumImpact();
        case ChessSoundEffect.error:
          HapticFeedback.heavyImpact();
      }
    }

    if (soundEnabled) {
      _channel.invokeMethod<void>('playSound', {'effect': effect.name}).catchError((_) {
        // Gracefully ignore when running in headless tests or non-Android hosts
      });
    }
  }
}
