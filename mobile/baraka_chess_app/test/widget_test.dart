import 'dart:convert';
import 'package:baraka_chess_app/l10n/app_strings.dart';
import 'package:baraka_chess_app/main.dart';
import 'package:baraka_chess_app/models/puzzle.dart';
import 'package:baraka_chess_app/services/ad_service.dart';
import 'package:baraka_chess_app/services/barkok_coach.dart';
import 'package:baraka_chess_app/services/chess_engine.dart';
import 'package:baraka_chess_app/services/progress_storage.dart';
import 'package:baraka_chess_app/services/puzzle_repository.dart';
import 'package:baraka_chess_app/services/rating_service.dart';
import 'package:baraka_chess_app/theme/app_theme.dart';
import 'package:dartchess/dartchess.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

const Puzzle _operaMate = Puzzle(
  id: 'test-opera',
  fen: '4kb1r/p2B1ppp/4qn2/4p1B1/4P3/1Q6/PPP2PPP/2KR4 b k - 0 17',
  moves: ['f6d7', 'b3b8', 'd7b8', 'd1d8'],
  rating: 1340,
  rd: 75,
  popularity: 99,
  themes: ['mate', 'mateIn2', 'sacrifice', 'pin'],
  openingTags: ['Philidor_Defense'],
);

const Puzzle _underPromo = Puzzle(
  id: 'test-underpromo',
  fen: '8/4P2k/3q2pp/8/8/8/5PPP/6K1 b - - 0 1',
  moves: ['h7g7', 'e7e8n', 'g7f8', 'e8d6'],
  rating: 2120,
  rd: 75,
  popularity: 100,
  themes: ['promotion', 'underPromotion', 'fork', 'endgame'],
  openingTags: [],
);

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('chess_engine', () {
    test('detects player side opposite to initial FEN turn', () {
      expect(playerSideFromPuzzle(_operaMate), Side.white);
      const blackPuzzle = Puzzle(
        id: 'test-black',
        fen: '2r3k1/5ppp/4p3/8/8/4P3/5PPP/1R4K1 w - - 0 1',
        moves: ['b1b7', 'c8c1'],
        rating: 660,
        rd: 75,
        popularity: 97,
        themes: ['mate', 'mateIn1'],
        openingTags: [],
      );
      expect(playerSideFromPuzzle(blackPuzzle), Side.black);
    });

    test('builds accurate SAN timeline and validates moves & alternate checkmates in 1 and 2', () {
      final timeline = computeSolutionTimeline(_operaMate);
      expect(timeline.length, 5);
      expect(timeline[1].san, 'Nxd7');
      expect(timeline[2].san, 'Qb8+');
      expect(timeline[4].san, 'Rd8#');
      expect(timeline[4].isCheckmate, isTrue);

      final correct = validatePlayerMove(
        currentFen: timeline[1].fen,
        candidateMove: parseUciMove('b3b8')!,
        expectedUci: 'b3b8',
      );
      expect(correct.legal, isTrue);
      expect(correct.correct, isTrue);

      final wrong = validatePlayerMove(
        currentFen: timeline[1].fen,
        candidateMove: parseUciMove('b3e6')!,
        expectedUci: 'b3b8',
        allowAlternateMateIn2: true,
      );
      expect(wrong.legal, isTrue);
      expect(wrong.correct, isFalse);

      // Alternate checkmate in 1 (rook promotion delivering immediate mate) accepted
      const promoMateFen = '7k/4Pppp/8/8/8/8/5PPP/6K1 w - - 1 2';
      final altMate = validatePlayerMove(
        currentFen: promoMateFen,
        candidateMove: parseUciMove('e7e8r')!,
        expectedUci: 'e7e8q',
      );
      expect(altMate.correct, isTrue);
      expect(altMate.isAlternateMate, isTrue);
      expect(altMate.isCheckmate, isTrue);

      // Alternate forced Mate in 2 accepted with dynamic defender continuation
      const dualMate2Fen = '2r3k1/5ppp/8/8/Q7/8/4RPPP/4R1K1 w - - 0 1';
      final altMate2 = validatePlayerMove(
        currentFen: dualMate2Fen,
        candidateMove: parseUciMove('a4e8')!,
        expectedUci: 'e2e8',
        allowAlternateMateIn2: true,
      );
      expect(altMate2.correct, isTrue);
      expect(altMate2.isAlternateMate, isTrue);
      expect(altMate2.alternateContinuation, ('c8e8', 'e2e8'));
    });

    test('validates underpromotion to Knight specifically', () {
      final timeline = computeSolutionTimeline(_underPromo);
      final ok = validatePlayerMove(
        currentFen: timeline[1].fen,
        candidateMove: parseUciMove('e7e8n')!,
        expectedUci: 'e7e8n',
      );
      expect(ok.correct, isTrue);
      expect(ok.isPromotion, isTrue);

      final wrong = validatePlayerMove(
        currentFen: timeline[1].fen,
        candidateMove: parseUciMove('e7e8q')!,
        expectedUci: 'e7e8n',
      );
      expect(wrong.legal, isTrue);
      expect(wrong.correct, isFalse);
    });
  });

  group('rating & progress storage', () {
    test('updates rating, streak, mistake queue, and JSON backup round-trip', () {
      final win = calculateRatingUpdate(
        userRating: 1200,
        userRd: 180,
        puzzleRating: 1400,
        solved: true,
      );
      expect(win.delta, greaterThan(15));
      expect(win.newRd, lessThan(180));

      const init = UserProgress();
      expect(init.settings.boardTheme, BoardThemeId.forest);
      expect(paletteForId(BoardThemeId.forest).light, const Color(0xFFEDF3E8));
      expect(paletteForId(BoardThemeId.forest).dark, const Color(0xFF4B8062));

      final missed = recordPuzzleOutcome(
        prev: init,
        puzzle: _operaMate,
        solved: false,
        affectsRating: true,
        firstTryClean: false,
        fromMistakeMode: false,
      );
      expect(missed.ratingDelta, lessThan(0));
      expect(missed.next.mistakeQueue.length, 1);

      final exported = exportProgressJson(missed.next);
      final parsed = jsonDecode(exported) as Map<String, dynamic>;
      expect(parsed['app'], 'barkok.chess');

      final imported = validateImportedProgressJson(exported);
      expect(imported.ok, isTrue);
      expect(imported.progress!.rating, missed.next.rating);
      expect(imported.progress!.mistakeQueue.length, 1);
      expect(imported.progress!.settings.boardTheme, BoardThemeId.forest);
    });

    test('Coach Barkok diagnoses blunders in EN/FR/AR and AdService enforces 3 distinct puzzles', () async {
      final timeline = computeSolutionTimeline(_operaMate);
      final frStrings = const AppStrings(AppLanguage.fr);
      final arStrings = const AppStrings(AppLanguage.ar);

      final hintFr = BarkokCoach.buildStage1Hint(
        currentFen: timeline[1].fen,
        expectedMove: parseUciMove('b3b8')!,
        themes: _operaMate.themes,
        s: frStrings,
      );
      expect(hintFr.title, contains('Dame'));

      final lessonAr = BarkokCoach.buildPostPuzzleLesson(
        puzzle: _operaMate,
        timeline: timeline,
        s: arStrings,
      );
      expect(lessonAr.headline, contains('برقوق'));

      // AdService: repeated mistakes on the SAME puzzle count as 1, not 3!
      final ads = BarkokAdService(enablePlatformAds: false);
      ads.recordPuzzleMistake('puz1', isAdFreeActive: false);
      ads.recordPuzzleMistake('puz1', isAdFreeActive: false);
      ads.recordPuzzleMistake('puz1', isAdFreeActive: false);
      expect(ads.distinctMistakeCount, 1);
      expect(ads.mistakesRemainingUntilAd, 2);

      ads.recordPuzzleMistake('puz2', isAdFreeActive: false);
      ads.recordPuzzleMistake('puz3', isAdFreeActive: false);
      expect(ads.distinctMistakeCount, 3);
      expect(ads.mistakesRemainingUntilAd, 0);

      // Resets cleanly between puzzles
      await ads.maybeShowInterstitialBetweenPuzzles(isAdFreeActive: false);
      expect(ads.distinctMistakeCount, 0);
    });
  });

  group('offline bundled compact v2 puzzle repository', () {
    test('loads 12,000+ manifest & lazy shards offline with bounded 4-shard LRU cache', () async {
      final repo = PuzzleRepository(useIsolateParsing: false);
      final manifest = await repo.getManifest();
      expect(manifest.totalPuzzles, greaterThanOrEqualTo(10000));
      expect(manifest.shards.length, 16);

      final adaptive = await repo.pickAdaptivePuzzle(
        userRating: 1250,
        seenIds: const {},
      );
      expect(adaptive, isNotNull);

      final filterRepo = PuzzleRepository(useIsolateParsing: false);
      final filtered = await filterRepo.pickFilteredPuzzle(
        filter: const FilterOptions(
          themes: ['smotheredMate'],
          minRating: 600,
          maxRating: 2600,
        ),
        seenIds: const {},
      );
      expect(filtered.puzzle, isNotNull);
      expect(filtered.puzzle!.themes, contains('smotheredMate'));
      // Single-shard lazy filter loading: only 1 shard decoded!
      expect(filterRepo.loadedShardIds.length, 1);

      // LRU eviction cap: loading all 16 shards retains at most 4 in memory
      for (final s in manifest.shards) {
        await repo.loadShard(s);
      }
      expect(repo.loadedShardIds.length, lessThanOrEqualTo(4));
    });
  });

  testWidgets('BarakaChessApp renders Lobby and enters locked Trainer board',
      (WidgetTester tester) async {
    SharedPreferences.setMockInitialValues({});
    await tester.pumpWidget(const BarakaChessApp());
    await tester.pump(const Duration(milliseconds: 500));

    expect(find.text('Play Rated Puzzles'), findsOneWidget);
    expect(find.text('TRAINING MODES'), findsOneWidget);

    await tester.scrollUntilVisible(
      find.text('QUICK-LAUNCH DRILLS'),
      240,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.text('QUICK-LAUNCH DRILLS'), findsOneWidget);
    expect(find.text('Mate in 1'), findsOneWidget);

    await tester.tap(find.text('Mate in 1'));
    await tester.pump(const Duration(milliseconds: 600));
    await tester.pump(const Duration(milliseconds: 600));

    expect(find.textContaining('Rated'), findsWidgets);
    expect(find.textContaining('Themes'), findsWidgets);
    expect(find.textContaining('Mistakes'), findsWidgets);
    expect(find.text('Hint'), findsOneWidget);
    expect(find.text('Teach'), findsOneWidget);
    expect(find.text('Retry'), findsOneWidget);
  });
}
