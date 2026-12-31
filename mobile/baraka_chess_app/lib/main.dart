import 'package:material_ui/material_ui.dart';
import 'screens/lobby_screen.dart';
import 'state/puzzle_controller.dart';
import 'theme/app_theme.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const BarakaChessApp());
}

class BarakaChessApp extends StatefulWidget {
  const BarakaChessApp({super.key, this.controller});

  final PuzzleController? controller;

  @override
  State<BarakaChessApp> createState() => _BarakaChessAppState();
}

class _BarakaChessAppState extends State<BarakaChessApp> {
  // Pre-build light & dark ThemeData ONCE so MaterialApp never re-runs
  // ColorScheme.fromSeed or AnimatedTheme interpolation during chess moves!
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
    return ValueListenableBuilder<ThemeMode>(
      valueListenable: _controller.themeModeNotifier,
      builder: (context, mode, _) {
        return MaterialApp(
          title: 'baraka.chess',
          debugShowCheckedModeBanner: false,
          theme: _lightTheme,
          darkTheme: _darkTheme,
          themeMode: mode,
          home: LobbyScreen(controller: _controller),
        );
      },
    );
  }
}
