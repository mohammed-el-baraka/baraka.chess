import 'package:material_ui/material_ui.dart';
import 'l10n/app_strings.dart';
import 'screens/lobby_screen.dart';
import 'state/puzzle_controller.dart';
import 'theme/app_theme.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const BarkokChessApp());
}

// Keep alias so existing tests importing BarakaChessApp continue working seamlessly
typedef BarakaChessApp = BarkokChessApp;

class BarkokChessApp extends StatefulWidget {
  const BarkokChessApp({super.key, this.controller});

  final PuzzleController? controller;

  @override
  State<BarkokChessApp> createState() => _BarkokChessAppState();
}

class _BarkokChessAppState extends State<BarkokChessApp> {
  static final ThemeData _lightTheme = buildBarakaLightTheme();
  static final ThemeData _darkTheme = buildBarakaDarkTheme();

  late final PuzzleController _controller;
  late final bool _ownsController;

  @override
  void initState() {
    super.initState();
    _ownsController = widget.controller == null;
    _controller = widget.controller ?? PuzzleController();
    _controller.init();
  }

  @override
  void dispose() {
    if (_ownsController) {
      _controller.dispose();
    }
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder<(ThemeMode, AppLanguage)>(
      valueListenable: _controller.appShellNotifier,
      builder: (context, shell, _) {
        final (mode, lang) = shell;
        return MaterialApp(
          title: 'Barkok Chess',
          debugShowCheckedModeBanner: false,
          theme: _lightTheme,
          darkTheme: _darkTheme,
          themeMode: mode,
          builder: (context, child) {
            return Directionality(
              textDirection: lang.textDirection,
              child: child ?? const SizedBox.shrink(),
            );
          },
          home: LobbyScreen(controller: _controller),
        );
      },
    );
  }
}
