import 'dart:math' as math;
import 'package:chessground/chessground.dart';
import 'package:dartchess/dartchess.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';
import '../data/theme_catalog.dart';
import '../models/puzzle.dart';
import '../services/chess_engine.dart';
import '../state/puzzle_controller.dart';
import '../theme/app_theme.dart';
import '../widgets/barkok_mascot.dart';
import '../widgets/brand_logo.dart';
import 'sheets.dart';

/// Chess.com-style locked viewport layout:
/// ZERO vertical scrolling around the chessboard so dragging pieces vertically
/// never competes with page scroll gestures.
class TrainerScreen extends StatefulWidget {
  const TrainerScreen({
    super.key,
    required this.controller,
    this.openFilterOnStart = false,
    this.openMistakesOnStart = false,
  });

  final PuzzleController controller;
  final bool openFilterOnStart;
  final bool openMistakesOnStart;

  @override
  State<TrainerScreen> createState() => _TrainerScreenState();
}

class _TrainerScreenState extends State<TrainerScreen> {
  @override
  void initState() {
    super.initState();
    if (widget.openFilterOnStart || widget.openMistakesOnStart) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        if (widget.openFilterOnStart) {
          showFilterSheet(context, widget.controller);
        } else if (widget.openMistakesOnStart) {
          showMistakesSheet(context, widget.controller);
        }
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final controller = widget.controller;
    return ListenableBuilder(
      listenable: controller,
      builder: (context, _) {
        final cs = Theme.of(context).colorScheme;
        final s = controller.strings;
        final progress = controller.progress;
        final settings = progress.settings;
        final palette = paletteForId(settings.boardTheme);
        final mistakeCount = progress.mistakeQueue.length;
        final canPop = Navigator.of(context).canPop();

        return Scaffold(
          resizeToAvoidBottomInset: false,
          appBar: AppBar(
            toolbarHeight: 52,
            automaticallyImplyLeading: false,
            leading: canPop
                ? IconButton(
                    tooltip: 'Back',
                    icon: const Icon(Icons.arrow_back_rounded, size: 22),
                    onPressed: () => Navigator.of(context).maybePop(),
                  )
                : null,
            titleSpacing: canPop ? 0 : 12,
            title: InkWell(
              borderRadius: BorderRadius.circular(10),
              onTap: canPop ? () => Navigator.of(context).maybePop() : null,
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const BarakaBrandLogo(size: 28),
                  const SizedBox(width: 8),
                  Flexible(
                    child: RichText(
                      overflow: TextOverflow.ellipsis,
                      text: TextSpan(
                        style: Theme.of(context).textTheme.titleMedium?.copyWith(
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.3,
                            ),
                        children: [
                          TextSpan(
                            text: s.appBrandFirst,
                            style: TextStyle(color: cs.onSurface),
                          ),
                          TextSpan(
                            text: s.appBrandAccent,
                            style: TextStyle(color: cs.primary),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
            actions: [
              // Compact Rating + Streak Pill
              InkWell(
                borderRadius: BorderRadius.circular(20),
                onTap: () => showStatsSheet(context, controller),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                  decoration: BoxDecoration(
                    color: cs.primaryContainer,
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: cs.primary.withValues(alpha: 0.25)),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        '${progress.rating}',
                        style: TextStyle(
                          fontWeight: FontWeight.w800,
                          fontSize: 13,
                          color: cs.onPrimaryContainer,
                          fontFeatures: const [FontFeature.tabularFigures()],
                        ),
                      ),
                      const SizedBox(width: 6),
                      Container(
                        width: 1,
                        height: 12,
                        color: cs.primary.withValues(alpha: 0.3),
                      ),
                      const SizedBox(width: 5),
                      Icon(
                        Icons.local_fire_department_rounded,
                        size: 14,
                        color: BarakaColors.goldFor(context),
                      ),
                      Text(
                        '${progress.streak}',
                        style: TextStyle(
                          fontWeight: FontWeight.w800,
                          fontSize: 12,
                          color: BarakaColors.goldFor(context),
                          fontFeatures: const [FontFeature.tabularFigures()],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              IconButton(
                tooltip: s.settingsSheetTitle,
                icon: const Icon(Icons.palette_outlined, size: 21),
                onPressed: () => showSettingsSheet(context, controller),
              ),
            ],
          ),
          body: SafeArea(
            top: false,
            child: Column(
              children: [
                // 1. Mode Switcher Bar
                Padding(
                  padding: const EdgeInsets.fromLTRB(12, 6, 12, 6),
                  child: SizedBox(
                    width: double.infinity,
                    child: SegmentedButton<TrainingMode>(
                      showSelectedIcon: false,
                      segments: [
                        ButtonSegment(
                          value: TrainingMode.rated,
                          label: Text(
                            s.ratedLabel,
                            style: const TextStyle(
                                fontSize: 12, fontWeight: FontWeight.w700),
                          ),
                          icon: const Icon(Icons.emoji_events_rounded, size: 15),
                        ),
                        ButtonSegment(
                          value: TrainingMode.custom,
                          label: Text(
                            s.themesLabel,
                            style: const TextStyle(
                                fontSize: 12, fontWeight: FontWeight.w700),
                          ),
                          icon: const Icon(Icons.filter_list_rounded, size: 15),
                        ),
                        ButtonSegment(
                          value: TrainingMode.mistakes,
                          label: Text(
                            s.mistakesNavLabel(mistakeCount),
                            style: const TextStyle(
                                fontSize: 12, fontWeight: FontWeight.w700),
                          ),
                          icon: const Icon(Icons.replay_rounded, size: 15),
                        ),
                      ],
                      selected: {controller.mode},
                      onSelectionChanged: (selection) {
                        final chosen = selection.first;
                        if (chosen == TrainingMode.custom) {
                          if (controller.mode == TrainingMode.custom) {
                            showFilterSheet(context, controller);
                          } else {
                            controller.switchMode(TrainingMode.custom);
                            showFilterSheet(context, controller);
                          }
                        } else if (chosen == TrainingMode.mistakes) {
                          if (controller.mode == TrainingMode.mistakes) {
                            showMistakesSheet(context, controller);
                          } else {
                            controller.switchMode(TrainingMode.mistakes);
                          }
                        } else {
                          controller.switchMode(chosen);
                        }
                      },
                    ),
                  ),
                ),

                // 2. Coach Barkok Live Teaching Strip directly above the board
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  child: _BarkokFeedbackCard(
                    controller: controller,
                    onOpenFilter: () => showFilterSheet(context, controller),
                    onOpenMistakes: () => showMistakesSheet(context, controller),
                    onOpenCoachSheet: () =>
                        _showBarkokLessonAndDetailsSheet(context, controller),
                  ),
                ),

                // 3. Locked Non-Scrollable Chessboard Area (always LTR coordinates!)
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
                    child: LayoutBuilder(
                      builder: (context, constraints) {
                        final boardSize = math.max(
                          180.0,
                          math.min(constraints.maxWidth, constraints.maxHeight),
                        );

                        if (controller.manifestError != null) {
                          return Center(
                            child: _BoardMessageBox(
                              size: boardSize,
                              icon: Icons.error_outline_rounded,
                              iconColor: BarakaColors.error,
                              title: 'Could not load puzzle dataset',
                              body: controller.manifestError!,
                              primaryLabel: s.retryBtn,
                              onPrimary: () => controller.bootDataset(),
                              secondaryLabel: s.customizeBtn,
                              onSecondary: () =>
                                  showSettingsSheet(context, controller),
                            ),
                          );
                        }

                        if (controller.emptyPoolMessage != null) {
                          return Center(
                            child: _BoardMessageBox(
                              size: boardSize,
                              icon: Icons.check_circle_outline_rounded,
                              iconColor: cs.primary,
                              title: controller.mode == TrainingMode.mistakes
                                  ? s.mistakesArenaTitle
                                  : s.themesArenaTitle,
                              body: controller.emptyPoolMessage!,
                              primaryLabel: controller.mode == TrainingMode.custom
                                  ? s.themesLabel
                                  : s.ratedLabel,
                              onPrimary: () {
                                if (controller.mode == TrainingMode.custom) {
                                  showFilterSheet(context, controller);
                                } else {
                                  controller.switchMode(TrainingMode.rated);
                                }
                              },
                            ),
                          );
                        }

                        return Center(
                          child: Directionality(
                            textDirection: TextDirection.ltr,
                            child: Stack(
                              alignment: Alignment.center,
                              children: [
                                RepaintBoundary(
                                  child: Container(
                                    width: boardSize,
                                    height: boardSize,
                                    decoration: BoxDecoration(
                                      borderRadius: BorderRadius.circular(14),
                                      border: Border.all(
                                        color:
                                            cs.outlineVariant.withValues(alpha: 0.7),
                                      ),
                                    ),
                                    child: ClipRRect(
                                      borderRadius: BorderRadius.circular(13),
                                      child: Chessboard(
                                        size: boardSize,
                                        controller: controller.boardController,
                                        orientation: controller.orientation,
                                        shapes: controller.shapes,
                                        onMove: (move, {viaDragAndDrop}) {
                                          controller.handleUserMove(move);
                                        },
                                        settings: ChessboardSettings(
                                          colorScheme: palette.scheme,
                                          pieceAssets:
                                              pieceAssetsForId(settings.pieceTheme),
                                          enableCoordinates: settings.showCoordinates,
                                          showLastMove: true,
                                          showValidMoves: true,
                                          animationDuration:
                                              const Duration(milliseconds: 180),
                                          borderRadius: BorderRadius.circular(13),
                                        ),
                                      ),
                                    ),
                                  ),
                                ),
                                if (controller.isLoadingPuzzle)
                                  Container(
                                    width: boardSize,
                                    height: boardSize,
                                    decoration: BoxDecoration(
                                      color: BarakaColors.darkBg
                                          .withValues(alpha: 0.42),
                                      borderRadius: BorderRadius.circular(14),
                                    ),
                                    child: Center(
                                      child: Card(
                                        child: Padding(
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 16,
                                            vertical: 10,
                                          ),
                                          child: Row(
                                            mainAxisSize: MainAxisSize.min,
                                            children: [
                                              SizedBox(
                                                width: 16,
                                                height: 16,
                                                child: CircularProgressIndicator(
                                                  strokeWidth: 2,
                                                  color: cs.primary,
                                                ),
                                              ),
                                              const SizedBox(width: 10),
                                              Text(
                                                s.loadingPuzzles,
                                                style: const TextStyle(
                                                  fontSize: 13,
                                                  fontWeight: FontWeight.w600,
                                                ),
                                              ),
                                            ],
                                          ),
                                        ),
                                      ),
                                    ),
                                  ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
                  ),
                ),

                // 4. Compact Horizontal Move Ribbon + Barkok Lesson Trigger
                Padding(
                  padding: const EdgeInsets.fromLTRB(12, 0, 12, 6),
                  child: _CompactMoveRibbon(
                    controller: controller,
                    onOpenPuzzleInfo: () =>
                        _showBarkokLessonAndDetailsSheet(context, controller),
                  ),
                ),

                // 5. Fixed Thumb-Friendly Bottom Control Bar
                _BottomActionBar(controller: controller),
              ],
            ),
          ),
        );
      },
    );
  }
}

void _showBarkokLessonAndDetailsSheet(
  BuildContext context,
  PuzzleController controller,
) {
  if (controller.puzzle == null) return;
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    builder: (ctx) => ListenableBuilder(
      listenable: controller,
      builder: (context, _) {
        final cs = Theme.of(context).colorScheme;
        final s = controller.strings;
        final activePuzzle = controller.puzzle;
        if (activePuzzle == null) return const SizedBox.shrink();
        final movesCount = activePuzzle.moves.length ~/ 2;
        final lesson = controller.activeLesson;
        final radarClue = controller.preSolveRadarClue;
        final gold = BarakaColors.goldFor(context);

        return Padding(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 26),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    BarkokMascot(mood: controller.coachMood, size: 44),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            s.coachName,
                            style: TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w900,
                              color: cs.onSurface,
                            ),
                          ),
                          Text(
                            '#${activePuzzle.id} · $movesCount ${movesCount == 1 ? 'move' : 'moves'}${controller.isCompleted ? ' · Elo ${activePuzzle.rating}' : ''}',
                            style: TextStyle(
                              fontSize: 12,
                              color: cs.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),

                if (controller.isCompleted && lesson != null) ...[
                  // Full Post-Solve / Post-Reveal Barkok Tactical Lesson Card!
                  Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: cs.primaryContainer.withValues(alpha: 0.65),
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(
                        color: cs.primary.withValues(alpha: 0.35),
                      ),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          lesson.headline,
                          style: TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.w800,
                            color: cs.primary,
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          lesson.explanation,
                          style: TextStyle(
                            fontSize: 13,
                            height: 1.45,
                            color: cs.onSurface,
                          ),
                        ),
                        const SizedBox(height: 10),
                        Container(
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: cs.surface,
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(
                              color: gold.withValues(alpha: 0.4),
                            ),
                          ),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Icon(Icons.lightbulb_rounded,
                                  size: 17, color: gold),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  lesson.takeaway,
                                  style: TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w600,
                                    height: 1.4,
                                    color: cs.onSurface,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),
                  Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    children: activePuzzle.themes
                        .map(
                          (t) => ActionChip(
                            visualDensity: VisualDensity.compact,
                            label: Text(
                              s.motif(t).label,
                              style: const TextStyle(
                                fontSize: 11.5,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            onPressed: () {
                              controller.practiceTheme(t);
                              Navigator.pop(context);
                            },
                          ),
                        )
                        .toList(),
                  ),
                  if (activePuzzle.openingTags.isNotEmpty) ...[
                    const SizedBox(height: 10),
                    Text(
                      'Opening: ${activePuzzle.openingTags.map(formatOpeningTag).join(' · ')}',
                      style:
                          TextStyle(fontSize: 12, color: cs.onSurfaceVariant),
                    ),
                  ],
                  const SizedBox(height: 14),
                  Wrap(
                    spacing: 8,
                    children: [
                      FilledButton.tonalIcon(
                        onPressed: () {
                          Clipboard.setData(
                              ClipboardData(text: controller.activeFen));
                          Navigator.pop(context);
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text('FEN copied to clipboard'),
                              duration: Duration(seconds: 2),
                            ),
                          );
                        },
                        icon: const Icon(Icons.copy_rounded, size: 16),
                        label: const Text('Copy FEN'),
                      ),
                      OutlinedButton.icon(
                        onPressed: () {
                          final url = Uri.parse(
                            lichessAnalysisUrl(
                              controller.activeFen,
                              controller.orientation,
                            ),
                          );
                          launchUrl(url, mode: LaunchMode.externalApplication);
                        },
                        icon: const Icon(Icons.open_in_new_rounded, size: 16),
                        label: const Text('Lichess Analysis'),
                      ),
                    ],
                  ),
                ] else ...[
                  // Pre-solve Barkok Tactical Radar Clue (teaches pattern thinking without spoiling coordinates!)
                  Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: cs.primaryContainer.withValues(alpha: 0.6),
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(
                        color: cs.primary.withValues(alpha: 0.3),
                      ),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          s.objectiveText(
                            activePuzzle.themes,
                            controller.progress.settings.showObjectiveHint,
                          ),
                          style: TextStyle(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w800,
                            color: cs.primary,
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          radarClue ?? '',
                          style: TextStyle(
                            fontSize: 13,
                            height: 1.45,
                            color: cs.onSurface,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: FilledButton.tonalIcon(
                          onPressed: () {
                            Navigator.pop(context);
                            controller.requestHint();
                          },
                          icon: const Icon(Icons.lightbulb_outline_rounded,
                              size: 17),
                          label: Text(s.hintBtn),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: () {
                            Navigator.pop(context);
                            controller.revealSolution();
                          },
                          icon: const Icon(Icons.school_outlined, size: 17),
                          label: Text(s.teachSolutionBtn),
                        ),
                      ),
                    ],
                  ),
                ],
              ],
            ),
          ),
        );
      },
    ),
  );
}

class _BarkokFeedbackCard extends StatelessWidget {
  const _BarkokFeedbackCard({
    required this.controller,
    required this.onOpenFilter,
    required this.onOpenMistakes,
    required this.onOpenCoachSheet,
  });

  final PuzzleController controller;
  final VoidCallback onOpenFilter;
  final VoidCallback onOpenMistakes;
  final VoidCallback onOpenCoachSheet;

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final s = controller.strings;
    final fb = controller.feedback;
    final puzzle = controller.puzzle;
    final objective = puzzle != null
        ? s.objectiveText(
            puzzle.themes,
            controller.progress.settings.showObjectiveHint,
          )
        : '';

    Color tint;
    if (controller.isAnalyzing) {
      tint = cs.primary;
    } else {
      switch (fb.tone) {
        case FeedbackTone.success:
          tint = BarakaColors.success;
        case FeedbackTone.error:
          tint = BarakaColors.error;
        case FeedbackTone.warning:
          tint = BarakaColors.goldFor(context);
        case FeedbackTone.info:
        case FeedbackTone.neutral:
          tint = cs.primary;
      }
    }

    return InkWell(
      borderRadius: BorderRadius.circular(14),
      onTap: onOpenCoachSheet,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
        decoration: BoxDecoration(
          color: fb.tone == FeedbackTone.neutral && !controller.isAnalyzing
              ? cs.surface
              : tint.withValues(alpha: 0.12),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(
            color: fb.tone == FeedbackTone.neutral && !controller.isAnalyzing
                ? cs.outlineVariant
                : tint.withValues(alpha: 0.4),
          ),
        ),
        child: Row(
          children: [
            BarkokMascot(mood: controller.coachMood, size: 36),
            const SizedBox(width: 8),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        width: 14,
                        height: 14,
                        decoration: BoxDecoration(
                          color: controller.playerSide == Side.white
                              ? BarakaColors.warmIvory
                              : BarakaColors.darkCharcoal,
                          borderRadius: BorderRadius.circular(4),
                          border: Border.all(
                            color: cs.primary.withValues(alpha: 0.45),
                          ),
                        ),
                      ),
                      const SizedBox(width: 5),
                      Expanded(
                        child: Text(
                          controller.isAnalyzing
                              ? s.analysisSandboxTitle
                              : fb.title,
                          style: TextStyle(
                            fontWeight: FontWeight.w800,
                            fontSize: 12.2,
                            color: cs.onSurface,
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 1.5),
                  Text(
                    controller.isAnalyzing
                        ? s.analysisSandboxSubtitle
                        : (fb.detail ?? objective),
                    style: TextStyle(
                      fontSize: 11,
                      color: cs.onSurfaceVariant,
                      height: 1.25,
                    ),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
              ),
            ),
            if (fb.ratingDelta != null && !controller.isAnalyzing)
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 4),
                child: Container(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                  decoration: BoxDecoration(
                    color: (fb.ratingDelta! >= 0
                            ? BarakaColors.success
                            : BarakaColors.error)
                        .withValues(alpha: 0.18),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Directionality(
                    textDirection: TextDirection.ltr,
                    child: Text(
                      fb.ratingDelta! >= 0
                          ? '+${fb.ratingDelta}'
                          : '${fb.ratingDelta}',
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                        color: fb.ratingDelta! >= 0
                            ? BarakaColors.success
                            : BarakaColors.error,
                      ),
                    ),
                  ),
                ),
              ),
            if (controller.mode == TrainingMode.custom)
              IconButton(
                visualDensity: VisualDensity.compact,
                padding: EdgeInsets.zero,
                constraints:
                    const BoxConstraints(minWidth: 30, minHeight: 30),
                icon: Icon(Icons.filter_alt_rounded,
                    size: 18, color: cs.primary),
                onPressed: onOpenFilter,
              ),
            if (controller.mode == TrainingMode.mistakes)
              IconButton(
                visualDensity: VisualDensity.compact,
                padding: EdgeInsets.zero,
                constraints:
                    const BoxConstraints(minWidth: 30, minHeight: 30),
                icon: const Icon(Icons.list_alt_rounded,
                    size: 18, color: BarakaColors.error),
                onPressed: onOpenMistakes,
              ),
            IconButton(
              visualDensity: VisualDensity.compact,
              padding: EdgeInsets.zero,
              constraints: const BoxConstraints(minWidth: 30, minHeight: 30),
              tooltip: 'Flip board',
              icon: Icon(Icons.swap_vert_rounded,
                  size: 18, color: cs.onSurfaceVariant),
              onPressed: controller.flipBoard,
            ),
          ],
        ),
      ),
    );
  }
}

class _CompactMoveRibbon extends StatelessWidget {
  const _CompactMoveRibbon({
    required this.controller,
    required this.onOpenPuzzleInfo,
  });

  final PuzzleController controller;
  final VoidCallback onOpenPuzzleInfo;

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final s = controller.strings;
    final puzzle = controller.puzzle;
    final fenParts = puzzle != null ? puzzle.fen.split(' ') : const <String>[];
    final initWhite = fenParts.length < 2 || fenParts[1] != 'b';
    final initFullMove =
        fenParts.length >= 6 ? (int.tryParse(fenParts[5]) ?? 1) : 1;

    String formatNodeMove(PlyNode node) {
      final plyIdx = node.ply - 1;
      final startHalf =
          (math.max(1, initFullMove) - 1) * 2 + (initWhite ? 0 : 1);
      final curHalf = startHalf + plyIdx;
      final moveNum = (curHalf ~/ 2) + 1;
      final isWhiteMove = curHalf % 2 == 0;
      if (isWhiteMove) return '$moveNum.${node.san ?? ''}';
      if (node.ply == 1) return '$moveNum…${node.san ?? ''}';
      return node.san ?? '';
    }

    final visible = controller.timeline.length > 1
        ? controller.timeline.sublist(
            1,
            math.min(controller.timeline.length, controller.maxReplayPly + 1),
          )
        : const <PlyNode>[];

    return Container(
      height: 44,
      padding: const EdgeInsets.symmetric(horizontal: 8),
      decoration: BoxDecoration(
        color: cs.surface,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: cs.outlineVariant),
      ),
      child: Row(
        children: [
          // Keep algebraic chess move list strictly LTR even in Arabic mode!
          Expanded(
            child: Directionality(
              textDirection: TextDirection.ltr,
              child: controller.isAnalyzing
                  ? (controller.analysisMoves.isEmpty
                      ? Text(
                          s.analysisSandboxSubtitle,
                          style: TextStyle(
                              fontSize: 11.5, color: cs.onSurfaceVariant),
                          overflow: TextOverflow.ellipsis,
                        )
                      : ListView.separated(
                          scrollDirection: Axis.horizontal,
                          itemCount: controller.analysisMoves.length,
                          separatorBuilder: (_, _) => const SizedBox(width: 5),
                          itemBuilder: (_, i) {
                            final m = controller.analysisMoves[i];
                            final showBlackDots = m.side == Side.black &&
                                (i == 0 ||
                                    controller.analysisMoves[i - 1].side !=
                                        Side.white);
                            final label = m.side == Side.white
                                ? '${m.moveNumber}.${m.san}'
                                : (showBlackDots
                                    ? '${m.moveNumber}…${m.san}'
                                    : m.san);
                            return Center(
                              child: Container(
                                padding: const EdgeInsets.symmetric(
                                    horizontal: 7, vertical: 3),
                                decoration: BoxDecoration(
                                  color: cs.primaryContainer,
                                  borderRadius: BorderRadius.circular(7),
                                ),
                                child: Text(
                                  label,
                                  style: TextStyle(
                                    fontFamily: 'monospace',
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w700,
                                    color: cs.onPrimaryContainer,
                                  ),
                                ),
                              ),
                            );
                          },
                        ))
                  : (visible.isEmpty
                      ? Text(
                          s.settingUpTitle,
                          style: TextStyle(
                              fontSize: 11.5, color: cs.onSurfaceVariant),
                        )
                      : ListView.separated(
                          scrollDirection: Axis.horizontal,
                          itemCount: visible.length,
                          separatorBuilder: (_, _) => const SizedBox(width: 5),
                          itemBuilder: (_, idx) {
                            final node = visible[idx];
                            final active = controller.viewPly == node.ply;
                            return Center(
                              child: InkWell(
                                borderRadius: BorderRadius.circular(7),
                                onTap: () => controller.goToPly(node.ply),
                                child: Container(
                                  padding: const EdgeInsets.symmetric(
                                      horizontal: 7, vertical: 3),
                                  decoration: BoxDecoration(
                                    color: active
                                        ? cs.primary
                                        : node.ply % 2 == 0
                                            ? cs.primaryContainer
                                            : cs.surfaceContainerHigh,
                                    borderRadius: BorderRadius.circular(7),
                                  ),
                                  child: Text(
                                    formatNodeMove(node),
                                    style: TextStyle(
                                      fontFamily: 'monospace',
                                      fontSize: 11.5,
                                      fontWeight: FontWeight.w700,
                                      color: active
                                          ? cs.onPrimary
                                          : cs.onSurface,
                                    ),
                                  ),
                                ),
                              ),
                            );
                          },
                        )),
            ),
          ),
          const SizedBox(width: 4),
          if (controller.isAnalyzing) ...[
            IconButton(
              visualDensity: VisualDensity.compact,
              padding: EdgeInsets.zero,
              constraints: const BoxConstraints(minWidth: 28, minHeight: 30),
              icon: const Icon(Icons.undo_rounded, size: 18),
              onPressed: controller.analysisMoves.isEmpty
                  ? null
                  : controller.undoAnalysisMove,
            ),
            IconButton(
              visualDensity: VisualDensity.compact,
              padding: EdgeInsets.zero,
              constraints: const BoxConstraints(minWidth: 28, minHeight: 30),
              icon: const Icon(Icons.restart_alt_rounded, size: 18),
              onPressed: controller.analysisMoves.isEmpty
                  ? null
                  : controller.resetAnalysis,
            ),
          ] else ...[
            if (controller.isViewingHistory)
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 2),
                child: InkWell(
                  borderRadius: BorderRadius.circular(10),
                  onTap: () => controller.goToPly(controller.currentPly),
                  child: Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(
                      color: cs.primary,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Text(
                      s.resumeBtn,
                      style: TextStyle(
                        fontSize: 10.5,
                        fontWeight: FontWeight.w800,
                        color: cs.onPrimary,
                      ),
                    ),
                  ),
                ),
              ),
            IconButton(
              visualDensity: VisualDensity.compact,
              padding: EdgeInsets.zero,
              constraints: const BoxConstraints(minWidth: 26, minHeight: 30),
              icon: const Icon(Icons.chevron_left_rounded, size: 20),
              onPressed: controller.viewPly > 0
                  ? () => controller.goToPly(controller.viewPly - 1)
                  : null,
            ),
            IconButton(
              visualDensity: VisualDensity.compact,
              padding: EdgeInsets.zero,
              constraints: const BoxConstraints(minWidth: 26, minHeight: 30),
              icon: const Icon(Icons.chevron_right_rounded, size: 20),
              onPressed: controller.viewPly < controller.maxReplayPly
                  ? () => controller.goToPly(controller.viewPly + 1)
                  : null,
            ),
          ],
          if (controller.puzzle != null)
            InkWell(
              borderRadius: BorderRadius.circular(10),
              onTap: onOpenPuzzleInfo,
              child: Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 7, vertical: 4),
                decoration: BoxDecoration(
                  color: controller.isCompleted
                      ? cs.primaryContainer
                      : cs.surfaceContainerHigh,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      Icons.school_rounded,
                      size: 14,
                      color: cs.primary,
                    ),
                    if (controller.isCompleted) ...[
                      const SizedBox(width: 3),
                      Text(
                        s.coachLessonBtn,
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w800,
                          color: cs.primary,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _BottomActionBar extends StatelessWidget {
  const _BottomActionBar({required this.controller});

  final PuzzleController controller;

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final s = controller.strings;
    final hasPuzzle = controller.puzzle != null;
    final done = controller.isCompleted;

    return Container(
      padding: const EdgeInsets.fromLTRB(10, 8, 10, 10),
      decoration: BoxDecoration(
        color: cs.surface,
        border: Border(top: BorderSide(color: cs.outlineVariant)),
      ),
      child: Row(
        children: [
          Expanded(
            child: _BarButton(
              icon: Icons.lightbulb_outline_rounded,
              iconColor: BarakaColors.goldFor(context),
              label: controller.hintLevel == 1 ? s.moveHintBtn : s.hintBtn,
              onTap: hasPuzzle &&
                      controller.status == PuzzleStatus.solving &&
                      !controller.isAnalyzing
                  ? controller.requestHint
                  : null,
            ),
          ),
          const SizedBox(width: 6),
          Expanded(
            child: _BarButton(
              icon: Icons.replay_rounded,
              label: s.retryBtn,
              onTap: hasPuzzle ? controller.retryPuzzle : null,
            ),
          ),
          const SizedBox(width: 6),
          Expanded(
            child: done
                ? _BarButton(
                    icon: Icons.school_rounded,
                    iconColor: cs.primary,
                    label: s.teachSolutionBtn,
                    onTap: hasPuzzle
                        ? () => _showBarkokLessonAndDetailsSheet(
                            context, controller)
                        : null,
                  )
                : _BarButton(
                    icon: Icons.school_outlined,
                    iconColor: cs.primary,
                    label: s.teachSolutionBtn,
                    onTap: hasPuzzle ? controller.revealSolution : null,
                  ),
          ),
          const SizedBox(width: 6),
          Expanded(
            child: _BarButton(
              icon: Icons.biotech_rounded,
              label: s.analyzeBtn,
              highlighted: controller.isAnalyzing,
              onTap: hasPuzzle ? controller.toggleAnalyze : null,
            ),
          ),
          const SizedBox(width: 6),
          Expanded(
            child: FilledButton(
              onPressed: () => controller.loadNextPuzzle(),
              style: FilledButton.styleFrom(
                backgroundColor: done ? cs.primary : cs.primaryContainer,
                foregroundColor:
                    done ? cs.onPrimary : cs.onPrimaryContainer,
                padding:
                    const EdgeInsets.symmetric(vertical: 10, horizontal: 6),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(Icons.arrow_forward_rounded, size: 18),
                  const SizedBox(height: 2),
                  Text(
                    done ? s.nextBtn : s.skipBtn,
                    style: const TextStyle(
                        fontSize: 11, fontWeight: FontWeight.w800),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _BarButton extends StatelessWidget {
  const _BarButton({
    required this.icon,
    required this.label,
    required this.onTap,
    this.iconColor,
    this.highlighted = false,
  });

  final IconData icon;
  final String label;
  final VoidCallback? onTap;
  final Color? iconColor;
  final bool highlighted;

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final enabled = onTap != null;

    return Material(
      color: highlighted ? cs.primaryContainer : cs.surfaceContainerHigh,
      borderRadius: BorderRadius.circular(14),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(14),
        child: Opacity(
          opacity: enabled ? 1.0 : 0.38,
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 4),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(
                  icon,
                  size: 18,
                  color:
                      highlighted ? cs.primary : (iconColor ?? cs.onSurface),
                ),
                const SizedBox(height: 2),
                Text(
                  label,
                  style: TextStyle(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w700,
                    color:
                        highlighted ? cs.onPrimaryContainer : cs.onSurface,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _BoardMessageBox extends StatelessWidget {
  const _BoardMessageBox({
    required this.size,
    required this.icon,
    required this.iconColor,
    required this.title,
    required this.body,
    required this.primaryLabel,
    required this.onPrimary,
    this.secondaryLabel,
    this.onSecondary,
  });

  final double size;
  final IconData icon;
  final Color iconColor;
  final String title;
  final String body;
  final String primaryLabel;
  final VoidCallback onPrimary;
  final String? secondaryLabel;
  final VoidCallback? onSecondary;

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Container(
      width: size,
      height: size,
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: cs.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: cs.outlineVariant),
      ),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(icon, size: 42, color: iconColor),
          const SizedBox(height: 12),
          Text(
            title,
            style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 8),
          Text(
            body,
            style: TextStyle(fontSize: 12.5, color: cs.onSurfaceVariant),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 16),
          Wrap(
            spacing: 8,
            children: [
              FilledButton(onPressed: onPrimary, child: Text(primaryLabel)),
              if (secondaryLabel != null && onSecondary != null)
                OutlinedButton(
                  onPressed: onSecondary,
                  child: Text(secondaryLabel!),
                ),
            ],
          ),
        ],
      ),
    );
  }
}
