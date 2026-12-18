import 'package:material_ui/material_ui.dart';

/// Official baraka.chess emerald-crystal Chess King icon (transparent corners).
class BarakaBrandLogo extends StatelessWidget {
  const BarakaBrandLogo({
    super.key,
    this.size = 34,
    this.elevated = false,
  });

  final double size;
  final bool elevated;

  @override
  Widget build(BuildContext context) {
    final image = Image.asset(
      'assets/images/app_icon.png',
      width: size,
      height: size,
      fit: BoxFit.contain,
      filterQuality: FilterQuality.medium,
      semanticLabel: 'baraka.chess icon',
    );

    if (!elevated) {
      return SizedBox(width: size, height: size, child: image);
    }

    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(size * 0.24),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF236349).withValues(alpha: 0.38),
            blurRadius: size * 0.34,
            offset: Offset(0, size * 0.1),
          ),
        ],
      ),
      child: image,
    );
  }
}
