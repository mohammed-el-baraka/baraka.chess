import 'package:material_ui/material_ui.dart';

/// Custom-drawn baraka.chess squircle Knight icon with #A78BFA bottom-right accent.
class BarakaBrandLogo extends StatelessWidget {
  const BarakaBrandLogo({super.key, this.size = 34});

  final double size;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: size,
      height: size,
      child: CustomPaint(painter: _BarakaLogoPainter()),
    );
  }
}

class _BarakaLogoPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final s = size.width / 108.0;

    // Dark indigo/violet squircle with subtle #2E1065 glow
    final bgRect = Rect.fromLTWH(3 * s, 3 * s, 102 * s, 102 * s);
    final bgRRect = RRect.fromRectAndRadius(bgRect, Radius.circular(26 * s));
    final bgPaint = Paint()
      ..shader = const RadialGradient(
        center: Alignment(-0.3, -0.45),
        radius: 0.9,
        colors: [Color(0xFF2E1065), Color(0xFF1E1B2E)],
      ).createShader(bgRect);
    canvas.drawRRect(bgRRect, bgPaint);

    // Subtle #A78BFA border
    canvas.drawRRect(
      bgRRect,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.4 * s
        ..color = const Color(0x55A78BFA),
    );

    // Bottom-right Amethyst tile accent + subtle adjacent tile
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(64 * s, 64 * s, 28 * s, 28 * s),
        Radius.circular(8 * s),
      ),
      Paint()..color = const Color(0xFFA78BFA),
    );
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(36 * s, 64 * s, 28 * s, 28 * s),
        Radius.circular(6 * s),
      ),
      Paint()..color = const Color(0x5A3B2D6E),
    );

    // Minimalist Knight silhouette (#F5F3FF)
    final knight = Path()
      ..moveTo(31 * s, 82 * s)
      ..lineTo(73 * s, 82 * s)
      ..lineTo(73 * s, 74.5 * s)
      ..lineTo(31 * s, 74.5 * s)
      ..close()
      ..moveTo(36.5 * s, 70 * s)
      ..lineTo(66.5 * s, 70 * s)
      ..lineTo(69.3 * s, 49.5 * s)
      ..cubicTo(
        73.3 * s,
        47 * s,
        76.5 * s,
        42.7 * s,
        76.5 * s,
        37.3 * s,
      )
      ..cubicTo(
        76.5 * s,
        29.3 * s,
        70.1 * s,
        23 * s,
        62 * s,
        23 * s,
      )
      ..cubicTo(
        58.4 * s,
        23 * s,
        55.1 * s,
        24.3 * s,
        52.5 * s,
        26.4 * s,
      )
      ..lineTo(44.5 * s, 23 * s)
      ..lineTo(34 * s, 34.8 * s)
      ..lineTo(40.8 * s, 39.6 * s)
      ..lineTo(37 * s, 47.3 * s)
      ..lineTo(48.2 * s, 45.9 * s)
      ..lineTo(36.5 * s, 70 * s)
      ..close();
    canvas.drawPath(knight, Paint()..color = const Color(0xFFF5F3FF));

    // Eye detail
    canvas.drawCircle(
      Offset(54 * s, 34.5 * s),
      2.3 * s,
      Paint()..color = const Color(0xFF1E1B2E),
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
