import 'dart:async';
import 'package:chessground/chessground.dart';
import 'package:dartchess/dartchess.dart';
import 'package:material_ui/material_ui.dart';
import '../l10n/app_strings.dart';
import '../models/puzzle.dart';
import '../services/ad_service.dart';
import '../services/barkok_coach.dart';
import '../services/chess_engine.dart';
import '../services/notification_service.dart';
import '../services/progress_storage.dart';
import '../services/puzzle_repository.dart';
import '../services/sound_haptics_service.dart';
import '../widgets/barkok_mascot.dart';

enum FeedbackTone { neutral, success, error, info, warning }

class FeedbackBannerState {
  const FeedbackBannerState({
    required this.tone,
    required this.title,
    this.detail,
    this.ratingDelta,
  });

  final FeedbackTone tone;
  final String title;
  final String? detail;
  final int? ratingDelta;
}

class AnalysisMoveNode {
  const AnalysisMoveNode({
    required this.san,
    required this.fen,
    required this.move,
    required this.side,
    required this.moveNumber,
    required this.isCheck,
    this.kingSquareInCheck,
  });

  final String san;
  final String fen;
  final NormalMove move;
  final Side side;
  final int moveNumber;
  final bool isCheck;
  final Square? kingSquareInCheck;
}

class PuzzleController extends ChangeNotifier {
  PuzzleController({
    PuzzleRepository? repository,
    ProgressStorage? storage,
    SoundHapticsService? audio,
    BarkokNotificationService? notifications,
    BarkokAdService? ads,
  })  : _repo = repository ?? PuzzleRepository(),
        _storage = storage ?? ProgressStorage(),
        _audio = audio ?? SoundHapticsService(),
        _notifications = notifications ?? BarkokNotificationService(),
        _ads = ads ?? BarkokAdService() {
    boardController = ChessboardController(
      game: const GameData(
        fen: kInitialFEN,
        playerSide: PlayerSide.none,
        sideToMove: Side.white,
        validMoves: {},
      ),
    );
  }

  final PuzzleRepository _repo;
  final ProgressStorage _storage;
  final SoundHapticsService _audio;
  final BarkokNotificationService _notifications;
  final BarkokAdService _ads;

  late final ChessboardController boardController;

  /// Only triggers MaterialApp rebuilds when themeMode or language changes!
  final ValueNotifier<(ThemeMode, AppLanguage)> appShellNotifier =
      ValueNotifier<(ThemeMode, AppLanguage)>(
    (ThemeMode.dark, AppLanguageX.detectSystemDefault()),
  );

  UserProgress _progress = const UserProgress();
  PuzzleManifest? _manifest;
  String? _manifestError;
  bool _isLoadingPuzzle = true;
  String? _emptyPoolMessage;

  TrainingMode _mode = TrainingMode.rated;
  FilterOptions _filter = const FilterOptions();
  int? _matchingCount;

  Puzzle? _puzzle;
  List<PlyNode> _timeline = const [];
  int _currentPly = 0;
  int _viewPly = 0;
  PuzzleStatus _status = PuzzleStatus.loading;
  Side _orientation = Side.white;
  Side _playerSide = Side.white;

  int _hintLevel = 0;
  Set<Shape> _shapes = const {};
  FeedbackBannerState _feedback = const FeedbackBannerState(
    tone: FeedbackTone.info,
    title: 'Barkok is loading puzzles…',
  );

  bool _isAnalyzing = false;
  String? _analysisBaseFen;
  List<AnalysisMoveNode> _analysisMoves = const [];

  bool _outcomeRecorded = false;
  bool _madeMistake = false;
  bool _usedAnyHint = false;
  bool _usedRevealOrFullHint = false;
  final Set<String> _sessionSeen = {};
  final List<Timer> _timers = [];
  bool _disposed = false;

  // Getters
  UserProgress get progress => _progress;
  AppLanguage get language => _progress.settings.effectiveLanguage;
  AppStrings get strings => AppStrings(language);
  BarkokAdService get adService => _ads;

  PuzzleManifest? get manifest => _manifest;
  String? get manifestError => _manifestError;
  bool get isLoadingPuzzle => _isLoadingPuzzle;
  String? get emptyPoolMessage => _emptyPoolMessage;
  TrainingMode get mode => _mode;
  FilterOptions get filter => _filter;
  int? get matchingCount => _matchingCount;
  Puzzle? get puzzle => _puzzle;
  List<PlyNode> get timeline => _timeline;
  int get currentPly => _currentPly;
  int get viewPly => _viewPly;
  PuzzleStatus get status => _status;
  Side get orientation => _orientation;
  Side get playerSide => _playerSide;
  int get hintLevel => _hintLevel;
  Set<Shape> get shapes => _shapes;
  FeedbackBannerState get feedback => _feedback;
  bool get isAnalyzing => _isAnalyzing;
  List<AnalysisMoveNode> get analysisMoves => _analysisMoves;
  List<String> get loadedShardIds => _repo.loadedShardIds;

  bool get isCompleted =>
      _status == PuzzleStatus.solved || _status == PuzzleStatus.revealed;

  bool get isViewingHistory =>
      !_isAnalyzing && _status == PuzzleStatus.solving && _viewPly < _currentPly;

  int get maxReplayPly =>
      isCompleted ? (_timeline.isEmpty ? 0 : _timeline.length - 1) : _currentPly;

  BarkokMood get coachMood {
    if (_status == PuzzleStatus.wrong) return BarkokMood.oops;
    if (_status == PuzzleStatus.solved) return BarkokMood.happy;
    if (_hintLevel > 0 || _status == PuzzleStatus.revealed) return BarkokMood.hint;
    if (_status == PuzzleStatus.solving) return BarkokMood.coaching;
    return BarkokMood.thinking;
  }

  TacticalLessonSummary? get activeLesson {
    final p = _puzzle;
    if (p == null || _timeline.length < 3 || !isCompleted) return null;
    return BarkokCoach.buildPostPuzzleLesson(
      puzzle: p,
      timeline: _timeline,
      s: strings,
    );
  }

  String? get preSolveRadarClue {
    final p = _puzzle;
    if (p == null || isCompleted) return null;
    return BarkokCoach.buildPreSolveClue(p, strings);
  }

  int get solvedTodayCount {
    final now = DateTime.now();
    final cutoff = DateTime(now.year, now.month, now.day).millisecondsSinceEpoch;
    return _progress.solvedIds.values.where((r) => r.solvedAt >= cutoff).length;
  }

  String get activeFen {
    if (_isAnalyzing) {
      if (_analysisMoves.isNotEmpty) return _analysisMoves.last.fen;
      if (_analysisBaseFen != null) return _analysisBaseFen!;
    }
    if (_timeline.isNotEmpty && _viewPly < _timeline.length) {
      return _timeline[_viewPly].fen;
    }
    return _puzzle?.fen ?? kInitialFEN;
  }

  Future<void> init() async {
    _progress = await _storage.load();
    _syncShellAndAudioSettings();
    notifyListeners();
    unawaited(_ads.init());
    unawaited(_syncDailyNotifications());
    await bootDataset();
  }

  void _syncShellAndAudioSettings() {
    _audio.soundEnabled = _progress.settings.soundEnabled;
    _audio.hapticsEnabled = _progress.settings.hapticsEnabled;
    unawaited(_ads.setAppSoundMuted(!_progress.settings.soundEnabled));
    final desiredMode =
        _progress.settings.themeMode == AppThemePreference.dark
            ? ThemeMode.dark
            : ThemeMode.light;
    final desiredLang = _progress.settings.effectiveLanguage;
    if (appShellNotifier.value != (desiredMode, desiredLang)) {
      appShellNotifier.value = (desiredMode, desiredLang);
    }
  }

  Future<void> _syncDailyNotifications() {
    return _notifications.syncDailyCoach(
      enabled: _progress.settings.notificationsEnabled,
      solvedToday: solvedTodayCount,
      streak: _progress.streak,
      lang: language,
    );
  }

  Future<void> triggerTestNotification() {
    return _notifications.sendTestNotification(
      solvedToday: solvedTodayCount,
      streak: _progress.streak,
      lang: language,
    );
  }

  Future<bool> unlock24hAdFreeViaRewardedVideo() async {
    final rewarded = await _ads.showRewardedFor24hAdFree();
    if (rewarded) {
      final until = DateTime.now()
          .add(const Duration(hours: 24))
          .millisecondsSinceEpoch;
      updateSettings(_progress.settings.copyWith(adFreeUntilMs: until));
      return true;
    }
    return false;
  }

  void setLanguage(AppLanguage nextLang) {
    updateSettings(_progress.settings.copyWith(language: nextLang));
  }

  void _clearTimers() {
    for (final t in _timers) {
      t.cancel();
    }
    _timers.clear();
  }

  void _schedule(Duration delay, VoidCallback fn) {
    final t = Timer(delay, () {
      if (!_disposed) fn();
    });
    _timers.add(t);
  }

  void _syncBoard({bool animate = true}) {
    if (_puzzle == null || _timeline.isEmpty) {
      boardController.updatePosition(
        const GameData(
          fen: kInitialFEN,
          playerSide: PlayerSide.none,
          sideToMove: Side.white,
          validMoves: {},
        ),
        animate: false,
      );
      return;
    }

    if (_isAnalyzing) {
      final fen = activeFen;
      final pos = positionFromFen(fen);
      final last = _analysisMoves.isNotEmpty
          ? _analysisMoves.last.move
          : (_viewPly < _timeline.length ? _timeline[_viewPly].move : null);
      boardController.updatePosition(
        GameData(
          fen: fen,
          playerSide: PlayerSide.both,
          sideToMove: pos.turn,
          validMoves: makeLegalMoves(pos),
          lastMove: last,
          kingSquareInCheck: kingInCheckSquare(pos),
        ),
        animate: animate,
      );
      return;
    }

    final idx = _viewPly.clamp(0, _timeline.length - 1);
    final node = _timeline[idx];
    final pos = positionFromFen(node.fen);
    final liveSolve = _status == PuzzleStatus.solving && _viewPly == _currentPly;

    boardController.updatePosition(
      GameData(
        fen: node.fen,
        playerSide: liveSolve
            ? (_playerSide == Side.white ? PlayerSide.white : PlayerSide.black)
            : PlayerSide.none,
        sideToMove: pos.turn,
        validMoves: liveSolve ? makeLegalMoves(pos) : const {},
        lastMove: node.move,
        kingSquareInCheck: node.kingSquareInCheck,
      ),
      animate: animate,
    );
  }

  Future<void> bootDataset({String? baseUrlOverride}) async {
    _manifestError = null;
    _isLoadingPuzzle = true;
    notifyListeners();

    _repo.setExternalBaseUrl(
      baseUrlOverride ?? _progress.settings.customPuzzleBaseUrl,
    );
    try {
      final mf = await _repo.getManifest();
      _manifest = mf;
      _filter = _filter.copyWith(
        minRating: mf.ratingMin.clamp(400, 3200),
        maxRating: mf.ratingMax.clamp(600, 3200),
      );
      await loadNextPuzzle(targetMode: _mode, skipInterstitialCheck: true);
    } catch (e) {
      _isLoadingPuzzle = false;
      _manifestError = e.toString();
      notifyListeners();
    }
  }

  void _startPuzzle(Puzzle nextPuzzle) {
    _clearTimers();
    final s = strings;
    final nextTimeline = computeSolutionTimeline(nextPuzzle);
    final side = playerSideFromPuzzle(nextPuzzle);

    _outcomeRecorded = false;
    _madeMistake = false;
    _usedAnyHint = false;
    _usedRevealOrFullHint = false;

    _emptyPoolMessage = null;
    _puzzle = nextPuzzle;
    _timeline = nextTimeline;
    _playerSide = side;
    _orientation = side;
    _currentPly = 0;
    _viewPly = 0;
    _status = PuzzleStatus.setup;
    _hintLevel = 0;
    _shapes = const {};
    _isAnalyzing = false;
    _analysisBaseFen = null;
    _analysisMoves = const [];
    _isLoadingPuzzle = false;
    _feedback = FeedbackBannerState(
      tone: FeedbackTone.info,
      title: s.settingUpTitle,
      detail: s.watchSetupDetail,
    );
    _syncBoard(animate: false);
    notifyListeners();

    _schedule(const Duration(milliseconds: 380), () {
      if (_timeline.length < 2) return;
      final curStrings = strings;
      final afterSetup = _timeline[1];
      _currentPly = 1;
      _viewPly = 1;
      _status = PuzzleStatus.solving;
      if (afterSetup.isCheck) {
        _audio.play(ChessSoundEffect.check);
      } else if (afterSetup.isCapture) {
        _audio.play(ChessSoundEffect.capture);
      } else {
        _audio.play(ChessSoundEffect.setup);
      }
      _feedback = FeedbackBannerState(
        tone: FeedbackTone.neutral,
        title: curStrings.yourTurnSide(_playerSide == Side.white),
        detail: curStrings.opponentPlayed(afterSetup.san ?? ''),
      );
      _syncBoard(animate: true);
      notifyListeners();
    });
  }

  Future<void> loadNextPuzzle({
    TrainingMode? targetMode,
    FilterOptions? targetFilter,
    String? specificPuzzleId,
    int? specificRatingHint,
    bool skipInterstitialCheck = false,
  }) async {
    _clearTimers();

    // Non-intrusive AdMob check: ONLY triggers between puzzles after 3 DISTINCT missed puzzles
    if (!skipInterstitialCheck) {
      await _ads.maybeShowInterstitialBetweenPuzzles(
        isAdFreeActive: _progress.settings.isAdFreeActive,
      );
    }

    final activeMode = targetMode ?? _mode;
    final activeFilter = targetFilter ?? _filter;
    final previousSide = _puzzle != null ? _playerSide : null;

    _isLoadingPuzzle = true;
    _emptyPoolMessage = null;
    _shapes = const {};
    _isAnalyzing = false;
    notifyListeners();

    try {
      if (specificPuzzleId != null) {
        final found = await _repo.getPuzzleById(
          specificPuzzleId,
          ratingHint: specificRatingHint,
        );
        if (found != null) {
          _sessionSeen.add(found.id);
          _startPuzzle(found);
          return;
        }
      }

      if (activeMode == TrainingMode.mistakes) {
        final queue = _progress.mistakeQueue;
        if (queue.isEmpty) {
          _isLoadingPuzzle = false;
          _puzzle = null;
          _emptyPoolMessage = strings.mistakesArenaDefault;
          _syncBoard(animate: false);
          notifyListeners();
          return;
        }
        final sorted = List<MistakeItem>.from(queue)
          ..sort((a, b) => a.lastTriedAt.compareTo(b.lastTriedAt));
        final pick = sorted.firstWhere(
          (m) => m.puzzleId != _puzzle?.id,
          orElse: () => sorted.first,
        );
        final found = await _repo.getPuzzleById(
          pick.puzzleId,
          ratingHint: pick.rating,
        );
        if (found == null) {
          _isLoadingPuzzle = false;
          _emptyPoolMessage =
              'Queued puzzle #${pick.puzzleId} was not found in the active dataset.';
          notifyListeners();
          return;
        }
        _startPuzzle(found);
        return;
      }

      final seenCombined = <String>{
        ..._progress.solvedIds.keys,
        ..._sessionSeen,
      };

      if (activeMode == TrainingMode.custom) {
        final result = await _repo.pickFilteredPuzzle(
          filter: activeFilter,
          seenIds: seenCombined,
          excludeId: _puzzle?.id,
        );
        _matchingCount = result.totalMatching;
        if (result.puzzle == null) {
          _isLoadingPuzzle = false;
          _puzzle = null;
          _emptyPoolMessage =
              result.totalMatching > 0 && activeFilter.unseenOnly
                  ? 'All ${result.totalMatching} matching puzzles solved! Disable "Unseen only" to replay.'
                  : 'No puzzles match your selected themes and rating range.';
          _syncBoard(animate: false);
          notifyListeners();
          return;
        }
        _sessionSeen.add(result.puzzle!.id);
        _startPuzzle(result.puzzle!);
        return;
      }

      final picked = await _repo.pickAdaptivePuzzle(
        userRating: _progress.rating,
        seenIds: seenCombined,
        excludeId: _puzzle?.id,
        preferredSide: previousSide?.opposite,
      );
      if (picked == null) {
        _isLoadingPuzzle = false;
        _emptyPoolMessage = 'No puzzles available in the loaded dataset.';
        notifyListeners();
        return;
      }
      _sessionSeen.add(picked.id);
      _startPuzzle(picked);
    } catch (e) {
      _isLoadingPuzzle = false;
      _manifestError = e.toString();
      notifyListeners();
    }
  }

  int? _recordOutcomeOnce(Puzzle activePuzzle, bool solved) {
    if (_outcomeRecorded) return null;
    _outcomeRecorded = true;
    final affectsRating = _mode == TrainingMode.rated;
    final firstTryClean =
        solved && !_madeMistake && !_usedRevealOrFullHint;

    final result = recordPuzzleOutcome(
      prev: _progress,
      puzzle: activePuzzle,
      solved: solved,
      affectsRating: affectsRating,
      firstTryClean: firstTryClean,
      fromMistakeMode: _mode == TrainingMode.mistakes,
    );
    _progress = result.next;
    unawaited(_storage.save(_progress));
    unawaited(_syncDailyNotifications());
    return affectsRating ? result.ratingDelta : null;
  }

  void handleUserMove(Move move) {
    if (move is! NormalMove) return;
    var activePuzzle = _puzzle;
    if (activePuzzle == null || _timeline.isEmpty) return;

    if (_isAnalyzing) {
      final fen = activeFen;
      final setup = Setup.parseFen(fen);
      final pos = Chess.fromSetup(setup);
      if (!pos.isLegal(move)) return;
      final isCapture = pos.board.pieceAt(move.to) != null ||
          (pos.board.roleAt(move.from) == Role.pawn &&
              move.from.file != move.to.file);
      final movingSide = pos.turn;
      final fullMoveNumber = setup.fullmoves;
      final (nextPos, san) = pos.makeSan(move);
      if (nextPos.isCheck) {
        _audio.play(ChessSoundEffect.check);
      } else if (move.promotion != null) {
        _audio.play(ChessSoundEffect.promote);
      } else if (isCapture) {
        _audio.play(ChessSoundEffect.capture);
      } else {
        _audio.play(ChessSoundEffect.move);
      }
      _analysisMoves = [
        ..._analysisMoves,
        AnalysisMoveNode(
          san: san,
          fen: nextPos.fen,
          move: move,
          side: movingSide,
          moveNumber: fullMoveNumber,
          isCheck: nextPos.isCheck,
          kingSquareInCheck: kingInCheckSquare(nextPos),
        ),
      ];
      _syncBoard(animate: true);
      notifyListeners();
      return;
    }

    if (_status != PuzzleStatus.solving) return;
    if (_viewPly != _currentPly) {
      _viewPly = _currentPly;
      _syncBoard(animate: true);
      notifyListeners();
      return;
    }
    if (_currentPly >= activePuzzle.moves.length ||
        _currentPly >= _timeline.length) {
      return;
    }

    final s = strings;
    final expectedUci = activePuzzle.moves[_currentPly];
    final currentNode = _timeline[_currentPly];
    final remainingPlies = activePuzzle.moves.length - _currentPly;
    final isMateObjective = activePuzzle.themes.contains('mate') ||
        (_timeline.isNotEmpty && _timeline.last.isCheckmate);
    final allowAlternateMateIn2 = isMateObjective && remainingPlies == 3;

    final check = validatePlayerMove(
      currentFen: currentNode.fen,
      candidateMove: move,
      expectedUci: expectedUci,
      allowAlternateMateIn2: allowAlternateMateIn2,
    );
    if (!check.legal) return;

    _hintLevel = 0;
    _shapes = const {};

    if (check.correct) {
      final nextPly = _currentPly + 1;

      if (check.isAlternateMate && check.alternateContinuation != null) {
        final (defReply, mateMove) = check.alternateContinuation!;
        activePuzzle = Puzzle(
          id: activePuzzle.id,
          fen: activePuzzle.fen,
          moves: [
            ...activePuzzle.moves.sublist(0, _currentPly),
            check.uci,
            defReply,
            mateMove,
          ],
          rating: activePuzzle.rating,
          rd: activePuzzle.rd,
          popularity: activePuzzle.popularity,
          themes: activePuzzle.themes,
          openingTags: activePuzzle.openingTags,
          gameUrl: activePuzzle.gameUrl,
        );
        _puzzle = activePuzzle;
        _timeline = computeSolutionTimeline(activePuzzle);
      } else if (check.isAlternateMate &&
          check.isCheckmate &&
          check.fen != null &&
          check.san != null) {
        _timeline = [
          ..._timeline.sublist(0, _currentPly + 1),
          PlyNode(
            ply: nextPly,
            fen: check.fen!,
            uci: check.uci,
            san: check.san!,
            move: move,
            isCheck: check.isCheck,
            isCheckmate: true,
            isCapture: check.isCapture,
            kingSquareInCheck: check.kingSquareInCheck,
          ),
        ];
      }

      final isLastMove =
          nextPly >= activePuzzle.moves.length || check.isCheckmate;

      _currentPly = nextPly;
      _viewPly = nextPly;

      if (isLastMove) {
        _status = PuzzleStatus.solved;
        _audio.play(ChessSoundEffect.solved);
        final cleanSolve = !_madeMistake && !_usedRevealOrFullHint;
        final delta = _recordOutcomeOnce(activePuzzle, cleanSolve);
        final lesson = BarkokCoach.buildPostPuzzleLesson(
          puzzle: activePuzzle,
          timeline: _timeline,
          s: s,
        );
        _feedback = FeedbackBannerState(
          tone: FeedbackTone.success,
          title: check.isCheckmate ? s.checkmateSolved : s.brilliantSolved,
          detail: check.isAlternateMate
              ? s.foundAltMate(check.san ?? '')
              : '${lesson.primaryMotifLabel} · ${cleanSolve ? (_usedAnyHint ? s.solvedWithPieceHint : s.solvedCleanFirst) : s.solvedAfterRetry}',
          ratingDelta: delta,
        );
        _syncBoard(animate: true);
        notifyListeners();

        // Policy-compliant auto-advance: never auto-trigger an interstitial on a timer!
        // When an interstitial is due after 3 distinct missed puzzles, pause on the
        // solved board so the ad appears ONLY when the player explicitly taps Next.
        if (_progress.settings.autoAdvance &&
            !_ads.isInterstitialDue(
              isAdFreeActive: _progress.settings.isAdFreeActive,
            )) {
          _schedule(const Duration(milliseconds: 1450), () {
            unawaited(loadNextPuzzle(skipInterstitialCheck: true));
          });
        }
      } else {
        if (check.isCheck) {
          _audio.play(ChessSoundEffect.check);
        } else if (check.isPromotion) {
          _audio.play(ChessSoundEffect.promote);
        } else if (check.isCapture) {
          _audio.play(ChessSoundEffect.capture);
        } else {
          _audio.play(ChessSoundEffect.move);
        }

        _status = PuzzleStatus.opponentReply;
        _feedback = FeedbackBannerState(
          tone: FeedbackTone.success,
          title: s.goodMove(check.san ?? ''),
          detail: check.isAlternateMate ? s.altMateFollowup : s.keepGoingDetail,
        );
        _syncBoard(animate: true);
        notifyListeners();

        _schedule(const Duration(milliseconds: 340), () {
          final replyPly = nextPly + 1;
          if (replyPly >= _timeline.length) return;
          final curStrings = strings;
          final replyNode = _timeline[replyPly];
          _currentPly = replyPly;
          _viewPly = replyPly;
          _status = PuzzleStatus.solving;
          if (replyNode.isCheck) {
            _audio.play(ChessSoundEffect.check);
          } else if (replyNode.isCapture) {
            _audio.play(ChessSoundEffect.capture);
          } else {
            _audio.play(ChessSoundEffect.move);
          }
          _feedback = FeedbackBannerState(
            tone: FeedbackTone.neutral,
            title: curStrings.yourTurnSide(_playerSide == Side.white),
            detail: curStrings.opponentReplied(replyNode.san ?? ''),
          );
          _syncBoard(animate: true);
          notifyListeners();
        });
      }
    } else {
      // Legal wrong move: record distinct puzzle mistake for gentle 3-puzzle AdMob rule
      // AND let Coach Barkok diagnose WHY the move failed!
      _madeMistake = true;
      _ads.recordPuzzleMistake(
        activePuzzle.id,
        isAdFreeActive: _progress.settings.isAdFreeActive,
      );
      _audio.play(ChessSoundEffect.error);
      _status = PuzzleStatus.wrong;
      _shapes = {
        Arrow(
          color: const Color(0xCCEF4444),
          orig: move.from,
          dest: move.to,
        ),
      };
      final delta = _recordOutcomeOnce(activePuzzle, false);
      final diagnosis = BarkokCoach.diagnoseWrongMove(
        fenBefore: currentNode.fen,
        fenAfterWrong: check.fen,
        candidateMove: move,
        expectedUci: expectedUci,
        themes: activePuzzle.themes,
        s: s,
      );
      _feedback = FeedbackBannerState(
        tone: FeedbackTone.error,
        title: s.wrongMoveTitle(check.san ?? move.uci),
        detail: diagnosis,
        ratingDelta: delta,
      );

      if (check.fen != null) {
        boardController.updatePosition(
          GameData(
            fen: check.fen!,
            playerSide: PlayerSide.none,
            sideToMove: _playerSide.opposite,
            validMoves: const {},
            lastMove: move,
          ),
          animate: true,
        );
      }
      notifyListeners();

      _schedule(const Duration(milliseconds: 520), () {
        _status = PuzzleStatus.solving;
        _shapes = const {};
        _syncBoard(animate: true);
        notifyListeners();
      });
    }
  }

  void requestHint() {
    final activePuzzle = _puzzle;
    if (activePuzzle == null || _status != PuzzleStatus.solving || _isAnalyzing) {
      return;
    }
    if (_viewPly != _currentPly) {
      _viewPly = _currentPly;
      _syncBoard(animate: true);
    }
    if (_currentPly >= activePuzzle.moves.length) return;
    final expectedMove = parseUciMove(activePuzzle.moves[_currentPly]);
    if (expectedMove == null) return;
    final currentFen = _timeline[_currentPly].fen;
    final s = strings;

    if (_hintLevel == 0) {
      _usedAnyHint = true;
      _hintLevel = 1;
      _shapes = {
        Circle(
          color: const Color(0xCC10B981),
          orig: expectedMove.from,
        ),
      };
      final coach = BarkokCoach.buildStage1Hint(
        currentFen: currentFen,
        expectedMove: expectedMove,
        themes: activePuzzle.themes,
        s: s,
      );
      _feedback = FeedbackBannerState(
        tone: FeedbackTone.info,
        title: coach.title,
        detail: coach.detail,
      );
    } else {
      _usedRevealOrFullHint = true;
      _hintLevel = 2;
      _shapes = {
        Arrow(
          color: const Color(0xCC10B981),
          orig: expectedMove.from,
          dest: expectedMove.to,
        ),
      };
      final coach = BarkokCoach.buildStage2Hint(
        currentFen: currentFen,
        expectedMove: expectedMove,
        themes: activePuzzle.themes,
        s: s,
      );
      _feedback = FeedbackBannerState(
        tone: FeedbackTone.warning,
        title: coach.title,
        detail: coach.detail,
      );
    }
    notifyListeners();
  }

  void revealSolution() {
    final activePuzzle = _puzzle;
    if (activePuzzle == null || _timeline.isEmpty) return;
    _clearTimers();
    _usedRevealOrFullHint = true;
    final delta = _recordOutcomeOnce(activePuzzle, false);
    final finalPly = _timeline.length - 1;
    _currentPly = finalPly;
    _viewPly = finalPly;
    _status = PuzzleStatus.revealed;
    _hintLevel = 0;
    _shapes = const {};
    _isAnalyzing = false;
    _analysisMoves = const [];

    final lesson = BarkokCoach.buildPostPuzzleLesson(
      puzzle: activePuzzle,
      timeline: _timeline,
      s: strings,
    );
    _feedback = FeedbackBannerState(
      tone: FeedbackTone.info,
      title: lesson.headline,
      detail: lesson.explanation,
      ratingDelta: delta,
    );
    _syncBoard(animate: true);
    notifyListeners();
  }

  void retryPuzzle() {
    final activePuzzle = _puzzle;
    if (activePuzzle == null || _timeline.length < 2) return;
    _clearTimers();
    final s = strings;
    _isAnalyzing = false;
    _analysisBaseFen = null;
    _analysisMoves = const [];
    _hintLevel = 0;
    _shapes = const {};
    _currentPly = 0;
    _viewPly = 0;
    _status = PuzzleStatus.setup;
    _feedback = FeedbackBannerState(
      tone: FeedbackTone.info,
      title: s.settingUpTitle,
      detail: s.watchSetupDetail,
    );
    _syncBoard(animate: false);
    notifyListeners();

    _schedule(const Duration(milliseconds: 320), () {
      final curStrings = strings;
      _currentPly = 1;
      _viewPly = 1;
      _status = PuzzleStatus.solving;
      _audio.play(ChessSoundEffect.setup);
      _feedback = FeedbackBannerState(
        tone: FeedbackTone.neutral,
        title: curStrings.yourTurnSide(_playerSide == Side.white),
        detail: curStrings.opponentPlayed(_timeline[1].san ?? ''),
      );
      _syncBoard(animate: true);
      notifyListeners();
    });
  }

  void toggleAnalyze() {
    if (_puzzle == null || _timeline.isEmpty) return;
    if (_isAnalyzing) {
      _isAnalyzing = false;
      _analysisBaseFen = null;
      _analysisMoves = const [];
    } else {
      _clearTimers();
      _isAnalyzing = true;
      _analysisBaseFen = _timeline[_viewPly].fen;
      _analysisMoves = const [];
      _hintLevel = 0;
      _shapes = const {};
    }
    _syncBoard(animate: false);
    notifyListeners();
  }

  void undoAnalysisMove() {
    if (_analysisMoves.isEmpty) return;
    _analysisMoves = _analysisMoves.sublist(0, _analysisMoves.length - 1);
    _syncBoard(animate: true);
    notifyListeners();
  }

  void resetAnalysis() {
    if (_analysisMoves.isEmpty) return;
    _analysisMoves = const [];
    _syncBoard(animate: false);
    notifyListeners();
  }

  void goToPly(int target) {
    if (_timeline.isEmpty) return;
    final clamped = target.clamp(0, maxReplayPly);
    _viewPly = clamped;
    if (_isAnalyzing) {
      _analysisBaseFen = _timeline[clamped].fen;
      _analysisMoves = const [];
    }
    _syncBoard(animate: true);
    notifyListeners();
  }

  void flipBoard() {
    _orientation = _orientation.opposite;
    notifyListeners();
  }

  void switchMode(TrainingMode nextMode) {
    _mode = nextMode;
    unawaited(loadNextPuzzle(targetMode: nextMode, skipInterstitialCheck: true));
  }

  void applyFilter(FilterOptions nextFilter) {
    _filter = nextFilter;
    _mode = TrainingMode.custom;
    unawaited(
      loadNextPuzzle(
        targetMode: TrainingMode.custom,
        targetFilter: nextFilter,
        skipInterstitialCheck: true,
      ),
    );
  }

  void practiceTheme(String themeId) {
    final nextFilter = FilterOptions(
      themes: [themeId],
      minRating: _manifest?.ratingMin ?? 600,
      maxRating: _manifest?.ratingMax ?? 2700,
      unseenOnly: false,
    );
    applyFilter(nextFilter);
  }

  void practiceSpecificMistake(String puzzleId, int ratingHint) {
    _mode = TrainingMode.mistakes;
    unawaited(
      loadNextPuzzle(
        targetMode: TrainingMode.mistakes,
        specificPuzzleId: puzzleId,
        specificRatingHint: ratingHint,
        skipInterstitialCheck: true,
      ),
    );
  }

  void updateSettings(UserSettings nextSettings) {
    final urlChanged = nextSettings.customPuzzleBaseUrl !=
        _progress.settings.customPuzzleBaseUrl;
    _progress = _progress.copyWith(settings: nextSettings);
    _syncShellAndAudioSettings();
    unawaited(_storage.save(_progress));
    unawaited(_syncDailyNotifications());
    notifyListeners();
    if (urlChanged) {
      unawaited(bootDataset(baseUrlOverride: nextSettings.customPuzzleBaseUrl));
    }
  }

  void importProgress(UserProgress imported) {
    _progress = imported;
    _syncShellAndAudioSettings();
    unawaited(_storage.save(_progress));
    unawaited(_syncDailyNotifications());
    notifyListeners();
  }

  void resetProgress() {
    _progress = UserProgress(settings: _progress.settings);
    _sessionSeen.clear();
    unawaited(_storage.save(_progress));
    unawaited(_syncDailyNotifications());
    notifyListeners();
  }

  void clearMistakeQueue() {
    _progress = _progress.copyWith(mistakeQueue: const []);
    unawaited(_storage.save(_progress));
    notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    _clearTimers();
    _ads.dispose();
    boardController.dispose();
    appShellNotifier.dispose();
    super.dispose();
  }
}
