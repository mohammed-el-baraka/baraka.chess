import 'package:chessground/chessground.dart';
import 'package:dartchess/dartchess.dart' show Side;
import 'package:material_ui/material_ui.dart';
import '../models/puzzle.dart';

class BarakaColors {
  // Primary seed / accent
  static const Color seed = Color(0xFFA78BFA);

  // Dark surface tokens
  static const Color darkBg = Color(0xFF0F0D1A);
  static const Color darkSurface = Color(0xFF1A162B);
  static const Color darkElevated = Color(0xFF241E3A);
  static const Color darkPrimary = Color(0xFFA78BFA);
  static const Color darkPrimaryContainer = Color(0xFF3B2D6E);
  static const Color darkOnSurface = Color(0xFFF5F3FF);
  static const Color darkMuted = Color(0xFFA9A2C6);

  // Light surface tokens
  static const Color lightBg = Color(0xFFFAF8FF);
  static const Color lightSurface = Color(0xFFFFFFFF);
  static const Color lightElevated = Color(0xFFF3EFFD);
  static const Color lightPrimary = Color(0xFF7C3AED);
  static const Color lightPrimaryContainer = Color(0xFFEDE9FE);
  static const Color lightOnSurface = Color(0xFF1E1B2E);
  static const Color lightMuted = Color(0xFF5B5478);

  // Semantic accents
  static const Color success = Color(0xFF10B981);
  static const Color error = Color(0xFFEF4444);
  static const Color warning = Color(0xFFF59E0B);
}

ThemeData buildBarakaDarkTheme() {
  final scheme = ColorScheme.fromSeed(
    seedColor: BarakaColors.seed,
    brightness: Brightness.dark,
  ).copyWith(
    surface: BarakaColors.darkSurface,
    surfaceContainerLowest: BarakaColors.darkBg,
    surfaceContainerLow: BarakaColors.darkSurface,
    surfaceContainer: BarakaColors.darkSurface,
    surfaceContainerHigh: BarakaColors.darkElevated,
    surfaceContainerHighest: BarakaColors.darkElevated,
    primary: BarakaColors.darkPrimary,
    onPrimary: BarakaColors.darkBg,
    primaryContainer: BarakaColors.darkPrimaryContainer,
    onPrimaryContainer: BarakaColors.darkOnSurface,
    onSurface: BarakaColors.darkOnSurface,
    onSurfaceVariant: BarakaColors.darkMuted,
    error: BarakaColors.error,
    outlineVariant: BarakaColors.darkPrimary.withValues(alpha: 0.18),
  );

  return ThemeData(
    useMaterial3: true,
    brightness: Brightness.dark,
    colorScheme: scheme,
    scaffoldBackgroundColor: BarakaColors.darkBg,
    appBarTheme: const AppBarTheme(
      backgroundColor: BarakaColors.darkSurface,
      foregroundColor: BarakaColors.darkOnSurface,
      elevation: 0,
      scrolledUnderElevation: 0,
      centerTitle: false,
    ),
    cardTheme: CardThemeData(
      color: BarakaColors.darkSurface,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(18),
        side: BorderSide(color: BarakaColors.darkPrimary.withValues(alpha: 0.16)),
      ),
    ),
    bottomSheetTheme: const BottomSheetThemeData(
      backgroundColor: BarakaColors.darkSurface,
      surfaceTintColor: Colors.transparent,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
    ),
    dialogTheme: DialogThemeData(
      backgroundColor: BarakaColors.darkSurface,
      surfaceTintColor: Colors.transparent,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
    ),
    segmentedButtonTheme: SegmentedButtonThemeData(
      style: ButtonStyle(
        visualDensity: VisualDensity.compact,
        backgroundColor: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return BarakaColors.darkPrimaryContainer;
          }
          return BarakaColors.darkSurface;
        }),
        foregroundColor: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return BarakaColors.darkOnSurface;
          }
          return BarakaColors.darkMuted;
        }),
        side: WidgetStatePropertyAll(
          BorderSide(color: BarakaColors.darkPrimary.withValues(alpha: 0.22)),
        ),
      ),
    ),
  );
}

ThemeData buildBarakaLightTheme() {
  final scheme = ColorScheme.fromSeed(
    seedColor: BarakaColors.seed,
    brightness: Brightness.light,
  ).copyWith(
    surface: BarakaColors.lightSurface,
    surfaceContainerLowest: BarakaColors.lightBg,
    surfaceContainerLow: BarakaColors.lightSurface,
    surfaceContainer: BarakaColors.lightSurface,
    surfaceContainerHigh: BarakaColors.lightElevated,
    surfaceContainerHighest: BarakaColors.lightPrimaryContainer,
    primary: BarakaColors.lightPrimary,
    onPrimary: Colors.white,
    primaryContainer: BarakaColors.lightPrimaryContainer,
    onPrimaryContainer: BarakaColors.lightOnSurface,
    onSurface: BarakaColors.lightOnSurface,
    onSurfaceVariant: BarakaColors.lightMuted,
    error: BarakaColors.error,
    outlineVariant: BarakaColors.lightPrimary.withValues(alpha: 0.16),
  );

  return ThemeData(
    useMaterial3: true,
    brightness: Brightness.light,
    colorScheme: scheme,
    scaffoldBackgroundColor: BarakaColors.lightBg,
    appBarTheme: const AppBarTheme(
      backgroundColor: BarakaColors.lightSurface,
      foregroundColor: BarakaColors.lightOnSurface,
      elevation: 0,
      scrolledUnderElevation: 0,
      centerTitle: false,
    ),
    cardTheme: CardThemeData(
      color: BarakaColors.lightSurface,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(18),
        side: BorderSide(color: BarakaColors.lightPrimary.withValues(alpha: 0.14)),
      ),
    ),
    bottomSheetTheme: const BottomSheetThemeData(
      backgroundColor: BarakaColors.lightSurface,
      surfaceTintColor: Colors.transparent,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
    ),
    dialogTheme: DialogThemeData(
      backgroundColor: BarakaColors.lightSurface,
      surfaceTintColor: Colors.transparent,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
    ),
    segmentedButtonTheme: SegmentedButtonThemeData(
      style: ButtonStyle(
        visualDensity: VisualDensity.compact,
        backgroundColor: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return BarakaColors.lightPrimary;
          }
          return BarakaColors.lightSurface;
        }),
        foregroundColor: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) {
            return Colors.white;
          }
          return BarakaColors.lightMuted;
        }),
        side: WidgetStatePropertyAll(
          BorderSide(color: BarakaColors.lightPrimary.withValues(alpha: 0.2)),
        ),
      ),
    ),
  );
}

class BoardPaletteSpec {
  const BoardPaletteSpec({
    required this.id,
    required this.label,
    required this.light,
    required this.dark,
    required this.scheme,
  });

  final BoardThemeId id;
  final String label;
  final Color light;
  final Color dark;
  final ChessboardColorScheme scheme;
}

ChessboardColorScheme _makeSolidScheme({
  required Color light,
  required Color dark,
  Color lastMove = const Color.fromRGBO(253, 224, 71, 0.45),
  Color selected = const Color.fromRGBO(124, 58, 237, 0.40),
  Color validMoves = const Color.fromRGBO(76, 29, 149, 0.35),
}) {
  return ChessboardColorScheme(
    lightSquare: light,
    darkSquare: dark,
    background: SolidColorChessboardBackground(
      lightSquare: light,
      darkSquare: dark,
    ),
    whiteCoordBackground: SolidColorChessboardBackground(
      lightSquare: light,
      darkSquare: dark,
      coordinates: true,
      orientation: Side.white,
    ),
    blackCoordBackground: SolidColorChessboardBackground(
      lightSquare: light,
      darkSquare: dark,
      coordinates: true,
      orientation: Side.black,
    ),
    lastMove: HighlightDetails(solidColor: lastMove),
    selected: HighlightDetails(solidColor: selected),
    validMoves: validMoves,
    validPremoves: const Color.fromRGBO(124, 58, 237, 0.25),
  );
}

final List<BoardPaletteSpec> kBoardPalettes = [
  BoardPaletteSpec(
    id: BoardThemeId.amethyst,
    label: 'Amethyst',
    light: const Color(0xFFF3EFFD),
    dark: const Color(0xFFA78BFA),
    scheme: _makeSolidScheme(
      light: const Color(0xFFF3EFFD),
      dark: const Color(0xFFA78BFA),
      lastMove: const Color.fromRGBO(253, 224, 71, 0.45),
      selected: const Color.fromRGBO(124, 58, 237, 0.40),
      validMoves: const Color.fromRGBO(76, 29, 149, 0.35),
    ),
  ),
  BoardPaletteSpec(
    id: BoardThemeId.walnut,
    label: 'Walnut',
    light: const Color(0xFFEBD7B7),
    dark: const Color(0xFFB58863),
    scheme: _makeSolidScheme(
      light: const Color(0xFFEBD7B7),
      dark: const Color(0xFFB58863),
    ),
  ),
  BoardPaletteSpec(
    id: BoardThemeId.slate,
    label: 'Slate',
    light: const Color(0xFFDCE4EC),
    dark: const Color(0xFF6C88A6),
    scheme: _makeSolidScheme(
      light: const Color(0xFFDCE4EC),
      dark: const Color(0xFF6C88A6),
    ),
  ),
  BoardPaletteSpec(
    id: BoardThemeId.emerald,
    label: 'Emerald',
    light: const Color(0xFFEEEED2),
    dark: const Color(0xFF769656),
    scheme: _makeSolidScheme(
      light: const Color(0xFFEEEED2),
      dark: const Color(0xFF769656),
      lastMove: const Color.fromRGBO(246, 246, 105, 0.56),
    ),
  ),
  BoardPaletteSpec(
    id: BoardThemeId.marble,
    label: 'Marble',
    light: const Color(0xFFECE9E4),
    dark: const Color(0xFF9B968E),
    scheme: _makeSolidScheme(
      light: const Color(0xFFECE9E4),
      dark: const Color(0xFF9B968E),
    ),
  ),
  BoardPaletteSpec(
    id: BoardThemeId.obsidian,
    label: 'Obsidian',
    light: const Color(0xFF8C96A6),
    dark: const Color(0xFF434C5C),
    scheme: _makeSolidScheme(
      light: const Color(0xFF8C96A6),
      dark: const Color(0xFF434C5C),
      lastMove: const Color.fromRGBO(167, 139, 250, 0.42),
    ),
  ),
];

BoardPaletteSpec paletteForId(BoardThemeId id) {
  return kBoardPalettes.firstWhere(
    (p) => p.id == id,
    orElse: () => kBoardPalettes.first,
  );
}

PieceAssets pieceAssetsForId(PieceThemeId id) {
  switch (id) {
    case PieceThemeId.cburnett:
      return PieceSet.cburnettAssets;
    case PieceThemeId.merida:
      return PieceSet.meridaAssets;
    case PieceThemeId.alpha:
      return PieceSet.alphaAssets;
  }
}
