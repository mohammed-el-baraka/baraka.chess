import 'package:flutter/services.dart';
import '../l10n/app_strings.dart';

class BarkokNotificationService {
  static const MethodChannel _channel =
      MethodChannel('com.barkokchess.app/notifications');

  static const int dailyPuzzleGoal = 3;

  Future<void> syncDailyCoach({
    required bool enabled,
    required int solvedToday,
    required int streak,
    required AppLanguage lang,
  }) async {
    try {
      await _channel.invokeMethod<void>('syncDailyCoach', {
        'enabled': enabled,
        'solvedToday': solvedToday,
        'streak': streak,
        'lang': lang.code,
      });
    } catch (_) {
      // Safe no-op in widget tests or non-Android environments
    }
  }

  Future<void> sendTestNotification({
    required int solvedToday,
    required int streak,
    required AppLanguage lang,
  }) async {
    try {
      await _channel.invokeMethod<void>('sendTestNotification', {
        'solvedToday': solvedToday,
        'streak': streak,
        'lang': lang.code,
      });
    } catch (_) {
      // Safe no-op in widget tests
    }
  }
}
