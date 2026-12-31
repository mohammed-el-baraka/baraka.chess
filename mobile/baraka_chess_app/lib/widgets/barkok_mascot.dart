import 'package:material_ui/material_ui.dart';

enum BarkokMood { thinking, happy, coaching, oops, hint }

/// Barkok — Friendly Android-bot-inspired emerald chess coach mascot
/// painted purely on Canvas (zero asset bloat, crisp at any DPI, 60fps fast).
class BarkokMascot extends StatelessWidget {
  const BarkokMascot({
    super.key,
    this.mood = BarkokMood.coaching,
    this.size = 38,
  });

  final BarkokMood mood;
  final double size;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: size,
      height: size,
      child: CustomPaint(
        painter: _BarkokPainter(mood: mood),
      ),
    );
  }
}

class _BarkokPainter extends CustomPainter {
  const _BarkokPainter({required this.mood});

  final BarkokMood mood;

  @override
  void paint(Canvas canvas, Size size) {
    final s = size.width / 64.0;
    final Color domeColor = switch (mood) {
      BarkokMood.oops => const Color(0xFFC24158),
      BarkokMood.happy => const Color(0xFF1F7A55),
      BarkokMood.hint => const Color(0xFF8A6327),
      BarkokMood.thinking || BarkokMood.coaching => const Color(0xFF236349),
    };
    const gold = Color(0xFFDBBC7B);
    const visor = Color(0xFF132019);

    // Subtle circular aura
    canvas.drawCircle(
      Offset(32 * s, 34 * s),
      28 * s,
      Paint()..color = domeColor.withValues(alpha: 0.15),
    );

    // Twin tilted Android-style antennae + gold chess tips
    final antennaPaint = Paint()
      ..color = domeColor
      ..strokeWidth = 3.2 * s
      ..strokeCap = StrokeCap.round;
    canvas.drawLine(Offset(21 * s, 17 * s), Offset(15 * s, 8 * s), antennaPaint);
    canvas.drawLine(Offset(43 * s, 17 * s), Offset(49 * s, 8 * s), antennaPaint);
    canvas.drawCircle(Offset(14.5 * s, 7.5 * s), 2.8 * s, Paint()..color = gold);
    canvas.drawCircle(Offset(49.5 * s, 7.5 * s), 2.8 * s, Paint()..color = gold);

    // Mini crown jewel at center top
    final crown = Path()
      ..moveTo(29 * s, 14 * s)
      ..lineTo(32 * s, 9.5 * s)
      ..lineTo(35 * s, 14 * s)
      ..close();
    canvas.drawPath(crown, Paint()..color = gold);

    // Semi-circular Android-inspired dome head
    final headRect = Rect.fromLTWH(12 * s, 14 * s, 40 * s, 26 * s);
    final headRRect = RRect.fromRectAndCorners(
      headRect,
      topLeft: Radius.circular(20 * s),
      topRight: Radius.circular(20 * s),
      bottomLeft: Radius.circular(3.5 * s),
      bottomRight: Radius.circular(3.5 * s),
    );
    canvas.drawRRect(headRRect, Paint()..color = domeColor);

    // Dark visor
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(17 * s, 23 * s, 30 * s, 11.5 * s),
        Radius.circular(5.75 * s),
      ),
      Paint()..color = visor,
    );

    // Mood-reactive eyes
    if (mood == BarkokMood.happy) {
      final arcPaint = Paint()
        ..color = const Color(0xFFAAD4AD)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.5 * s
        ..strokeCap = StrokeCap.round;
      canvas.drawArc(
        Rect.fromCenter(center: Offset(24 * s, 30.2 * s), width: 5.5 * s, height: 4.8 * s),
        3.14,
        3.14,
        false,
        arcPaint,
      );
      canvas.drawArc(
        Rect.fromCenter(center: Offset(40 * s, 30.2 * s), width: 5.5 * s, height: 4.8 * s),
        3.14,
        3.14,
        false,
        arcPaint,
      );
    } else if (mood == BarkokMood.oops) {
      final eyePaint = Paint()..color = const Color(0xFFFDE2E4);
      canvas.drawCircle(Offset(24 * s, 28.8 * s), 2.6 * s, eyePaint);
      canvas.drawCircle(Offset(40 * s, 28.8 * s), 2.6 * s, eyePaint);
    } else if (mood == BarkokMood.hint) {
      final eyePaint = Paint()..color = const Color(0xFFFDE68A);
      canvas.drawCircle(Offset(24 * s, 28.8 * s), 2.8 * s, eyePaint);
      canvas.drawCircle(Offset(40 * s, 28.8 * s), 2.0 * s, eyePaint);
    } else {
      final eyePaint = Paint()..color = const Color(0xFFFAFAF7);
      final sparkPaint = Paint()..color = const Color(0xFFAAD4AD);
      canvas.drawCircle(Offset(24 * s, 28.8 * s), 2.8 * s, eyePaint);
      canvas.drawCircle(Offset(40 * s, 28.8 * s), 2.8 * s, eyePaint);
      canvas.drawCircle(Offset(24.8 * s, 28.1 * s), 0.9 * s, sparkPaint);
      canvas.drawCircle(Offset(40.8 * s, 28.1 * s), 0.9 * s, sparkPaint);
    }

    // Compact torso & arms
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(15 * s, 42.5 * s, 34 * s, 14 * s),
        Radius.circular(6 * s),
      ),
      Paint()..color = domeColor,
    );
    final armPaint = Paint()..color = const Color(0xFF4B8062);
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(8.5 * s, 43 * s, 4.5 * s, 11 * s),
        Radius.circular(2.25 * s),
      ),
      armPaint,
    );
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(51 * s, 43 * s, 4.5 * s, 11 * s),
        Radius.circular(2.25 * s),
      ),
      armPaint,
    );

    // 2x2 chessboard emblem on chest
    final lightSq = Paint()..color = const Color(0xFFEDF3E8);
    final goldSq = Paint()..color = gold;
    canvas.drawRect(Rect.fromLTWH(28 * s, 45.5 * s, 4 * s, 4 * s), lightSq);
    canvas.drawRect(Rect.fromLTWH(32 * s, 45.5 * s, 4 * s, 4 * s), goldSq);
    canvas.drawRect(Rect.fromLTWH(28 * s, 49.5 * s, 4 * s, 4 * s), goldSq);
    canvas.drawRect(Rect.fromLTWH(32 * s, 49.5 * s, 4 * s, 4 * s), lightSq);
  }

  @override
  bool shouldRepaint(covariant _BarkokPainter oldDelegate) =>
      oldDelegate.mood != mood;
}
