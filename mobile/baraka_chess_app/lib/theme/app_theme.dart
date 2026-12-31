import 'package:chessground/chessground.dart';
import 'package:dartchess/dartchess.dart' show Side;
import 'package:material_ui/material_ui.dart';
import '../models/puzzle.dart';

class BarakaColors {
  // Brand core 5
  static const Color forestGreen = Color(0xFF236349);
  static const Color deepGreen = Color(0xFF184D38);
  static const Color sageGreen = Color(0xFF4B8062);
  static const Color warmIvory = Color(0xFFFAFAF7);
  static const Color softSage = Color(0xFFEDF3E8);
  static const Color darkCharcoal = Color(0xFF202B27);

  // Light mode exact tokens
  static const Color lightBg = warmIvory;
  static const Color lightSurface = Color(0xFFFFFFFF);
  static const Color lightElevated = softSage;
  static const Color lightPrimary = forestGreen;
  static const Color lightPrimaryContainer = softSage;
  static const Color lightOnSurface = darkCharcoal;
  static const Color lightSecondaryText = Color(0xFF52605A);
  static const Color lightMutedText = Color(0xFF63716A);
  static const Color lightBorder = Color(0xFFE2E6DE);
  static const Color lightGold = Color(0xFF95692D);
  static const Color lightPaleGold = Color(0xFFFAF3E7);

  // Dark mode exact tokens
  static const Color darkPrimary = Color(0xFFAAD4AD);
  static const Color darkLightGreen = Color(0xFFBCE1B9);
  static const Color darkHoverGreen = Color(0xFFC4E6C2);
  static const Color darkBg = Color(0xFF151C18);
  static const Color darkSurface = Color(0xFF1C261F);
  static const Color darkSecondarySurface = Color(0xFF202B23);
  static const Color darkPrimaryContainer = Color(0xFF26362A);
  static const Color darkOnSurface = Color(0xFFEEF3E9);
  static const Color darkSecondaryText = Color(0xFFBECABE);
  static const Color darkMutedText = Color(0xFFA5B4A5);
  static const Color darkBorder = Color(0xFF344237);
  static const Color darkGold = Color(0xFFDBBC7B);

  // Semantic accents
  static const Color success = Color(0xFF10B981);
  static const Color error = Color(0xFFEF4444);

  static Color goldFor(BuildContext context) {
    return Theme.of(context).brightness == Brightness.dark
        ? darkGold
        : lightGold;
  }
}

ThemeData buildBarakaDarkTheme() {
  final scheme = ColorScheme.fromSeed(
    seedColor: BarakaColors.forestGreen,
    brightness: Brightness.dark,
  ).copyWith(
    surface: BarakaColors.darkSurface,
    surfaceContainerLowest: BarakaColors.darkBg,
    surfaceContainerLow: BarakaColors.darkSurface,
    surfaceContainer: BarakaColors.darkSurface,
    surfaceContainerHigh: BarakaColors.darkSecondarySurface,
    surfaceContainerHighest: BarakaColors.darkPrimaryContainer,
    primary: BarakaColors.darkPrimary,
    onPrimary: BarakaColors.darkBg,
    primaryContainer: BarakaColors.darkPrimaryContainer,
    onPrimaryContainer: BarakaColors.darkOnSurface,
    secondary: BarakaColors.darkLightGreen,
    tertiary: BarakaColors.darkGold,
    onSurface: BarakaColors.darkOnSurface,
    onSurfaceVariant: BarakaColors.darkSecondaryText,
    error: BarakaColors.error,
    outline: BarakaColors.darkBorder,
    outlineVariant: BarakaColors.darkBorder,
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
        side: const BorderSide(color: BarakaColors.darkBorder),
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
            return BarakaColors.darkPrimary;
          }
          return BarakaColors.darkSecondaryText;
        }),
        side: const WidgetStatePropertyAll(
          BorderSide(color: BarakaColors.darkBorder),
        ),
      ),
    ),
  );
}

ThemeData buildBarakaLightTheme() {
  final scheme = ColorScheme.fromSeed(
    seedColor: BarakaColors.forestGreen,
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
    secondary: BarakaColors.sageGreen,
    tertiary: BarakaColors.lightGold,
    onSurface: BarakaColors.lightOnSurface,
    onSurfaceVariant: BarakaColors.lightSecondaryText,
    error: BarakaColors.error,
    outline: BarakaColors.lightBorder,
    outlineVariant: BarakaColors.lightBorder,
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
        side: const BorderSide(color: BarakaColors.lightBorder),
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
          return BarakaColors.lightSecondaryText;
        }),
        side: const WidgetStatePropertyAll(
          BorderSide(color: BarakaColors.lightBorder),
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
  Color lastMove = const Color.fromRGBO(219, 188, 123, 0.52),
  Color selected = const Color.fromRGBO(35, 99, 73, 0.42),
  Color validMoves = const Color.fromRGBO(24, 77, 56, 0.42),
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
    validPremoves: const Color.fromRGBO(35, 99, 73, 0.25),
  );
}

final List<BoardPaletteSpec> kBoardPalettes = [
  BoardPaletteSpec(
    id: BoardThemeId.forest,
    label: 'Forest',
    light: const Color(0xFFEDF3E8),
    dark: const Color(0xFF4B8062),
    scheme: _makeSolidScheme(
      light: const Color(0xFFEDF3E8),
      dark: const Color(0xFF4B8062),
      lastMove: const Color.fromRGBO(219, 188, 123, 0.52),
      selected: const Color.fromRGBO(35, 99, 73, 0.42),
      validMoves: const Color.fromRGBO(24, 77, 56, 0.42),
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
      lastMove: const Color.fromRGBO(170, 212, 173, 0.42),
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
    case PieceThemeId.staunty:
      return PieceSet.stauntyAssets;
    case PieceThemeId.maestro:
      return PieceSet.maestroAssets;
    case PieceThemeId.alpha:
      return PieceSet.alphaAssets;
    case PieceThemeId.horsey:
      return PieceSet.horseyAssets;
  }
}
