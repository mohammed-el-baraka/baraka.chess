import 'package:material_ui/material_ui.dart';
import 'models/puzzle.dart';
import 'screens/trainer_screen.dart';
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
    return ListenableBuilder(
      listenable: _controller,
      builder: (context, _) {
        final mode = _controller.progress.settings.themeMode ==
                AppThemePreference.dark
            ? ThemeMode.dark
            : ThemeMode.light;

        return MaterialApp(
          title: 'baraka.chess',
          debugShowCheckedModeBanner: false,
          theme: buildBarakaLightTheme(),
          darkTheme: buildBarakaDarkTheme(),
          themeMode: mode,
          home: TrainerScreen(controller: _controller),
        );
      },
    );
  }
}
