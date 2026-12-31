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
                    tooltip: 'Back to Lobby',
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
                  const BarakaBrandLogo(size: 30),
                  const SizedBox(width: 9),
                  RichText(
                    text: TextSpan(
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.w800,
                            letterSpacing: -0.3,
                          ),
                      children: [
                        TextSpan(text: 'baraka', style: TextStyle(color: cs.onSurface)),
                        TextSpan(text: '.chess', style: TextStyle(color: cs.primary)),
                      ],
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
                tooltip: 'Settings',
                icon: const Icon(Icons.tune_rounded, size: 21),
                onPressed: () => showSettingsSheet(context, controller),
              ),
              IconButton(
                tooltip: 'About baraka.chess',
                icon: const Icon(Icons.info_outline_rounded, size: 21),
                onPressed: () => showAboutBarakaSheet(context),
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
                        const ButtonSegment(
                          value: TrainingMode.rated,
                          label: Text(
                            'Rated',
                            style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
                          ),
                          icon: Icon(Icons.emoji_events_rounded, size: 15),
                        ),
                        const ButtonSegment(
                          value: TrainingMode.custom,
                          label: Text(
                            'Themes',
                            style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
                          ),
                          icon: Icon(Icons.filter_list_rounded, size: 15),
                        ),
                        ButtonSegment(
                          value: TrainingMode.mistakes,
                          label: Text(
                            mistakeCount > 0 ? 'Mistakes ($mistakeCount)' : 'Mistakes',
                            style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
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

                // 2. Turn & Live Feedback Strip directly above the board
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  child: _FeedbackCard(
                    controller: controller,
                    onOpenFilter: () => showFilterSheet(context, controller),
                    onOpenMistakes: () => showMistakesSheet(context, controller),
                  ),
                ),

                // 3. Locked Non-Scrollable Chessboard Area (fills remaining vertical space cleanly)
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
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
                              primaryLabel: 'Retry',
                              onPrimary: () => controller.bootDataset(),
                              secondaryLabel: 'Settings',
                              onSecondary: () => showSettingsSheet(context, controller),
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
                                  ? 'All caught up!'
                                  : 'No matching puzzles',
                              body: controller.emptyPoolMessage!,
                              primaryLabel: controller.mode == TrainingMode.custom
                                  ? 'Adjust Filters'
                                  : 'Back to Rated',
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
                          child: Stack(
                            alignment: Alignment.center,
                            children: [
                              // RepaintBoundary + lightweight border instead of expensive 18px
                              // blurred BoxShadow keeps 60fps piece dragging effortless on low-end GPUs
                              RepaintBoundary(
                                child: Container(
                                  width: boardSize,
                                  height: boardSize,
                                  decoration: BoxDecoration(
                                    borderRadius: BorderRadius.circular(14),
                                    border: Border.all(
                                      color: cs.outlineVariant.withValues(alpha: 0.7),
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
                                        pieceAssets: pieceAssetsForId(settings.pieceTheme),
                                        enableCoordinates: settings.showCoordinates,
                                        showLastMove: true,
                                        showValidMoves: true,
                                        animationDuration: const Duration(milliseconds: 180),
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
                                    color: BarakaColors.darkBg.withValues(alpha: 0.42),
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
                                            const Text(
                                              'Loading puzzle…',
                                              style: TextStyle(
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
                        );
                      },
                    ),
                  ),
                ),

                // 4. Compact Horizontal Move Ribbon + Replay Controls + Puzzle Info Trigger
                Padding(
                  padding: const EdgeInsets.fromLTRB(12, 0, 12, 6),
                  child: _CompactMoveRibbon(
                    controller: controller,
                    onOpenPuzzleInfo: () => _showPuzzleDetailsSheet(context, controller),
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

void _showPuzzleDetailsSheet(BuildContext context, PuzzleController controller) {
  final puzzle = controller.puzzle;
  if (puzzle == null) return;
  showModalBottomSheet<void>(
    context: context,
    useSafeArea: true,
    builder: (ctx) => ListenableBuilder(
      listenable: controller,
      builder: (context, _) {
        final cs = Theme.of(context).colorScheme;
        final activePuzzle = controller.puzzle;
        if (activePuzzle == null) return const SizedBox.shrink();
        final movesCount = activePuzzle.moves.length ~/ 2;

        return Padding(
          padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Icon(Icons.extension_rounded, size: 20, color: cs.primary),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'Puzzle #${activePuzzle.id}',
                      style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
                    ),
                  ),
                  Text(
                    '$movesCount ${movesCount == 1 ? 'move' : 'moves'}${controller.isCompleted ? ' · Rating ${activePuzzle.rating}' : ''}',
                    style: TextStyle(fontSize: 12, color: cs.onSurfaceVariant),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              if (controller.isCompleted) ...[
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: activePuzzle.themes
                      .map(
                        (t) => ActionChip(
                          visualDensity: VisualDensity.compact,
                          label: Text(
                            getThemeLabel(t),
                            style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600),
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
                    style: TextStyle(fontSize: 12, color: cs.onSurfaceVariant),
                  ),
                ],
                const SizedBox(height: 12),
                Wrap(
                  spacing: 8,
                  children: [
                    FilledButton.tonalIcon(
                      onPressed: () {
                        Clipboard.setData(ClipboardData(text: controller.activeFen));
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
                          lichessAnalysisUrl(controller.activeFen, controller.orientation),
                        );
                        launchUrl(url, mode: LaunchMode.externalApplication);
                      },
                      icon: const Icon(Icons.open_in_new_rounded, size: 16),
                      label: const Text('Lichess Analysis'),
                    ),
                  ],
                ),
              ] else ...[
                Text(
                  'Solve or reveal the puzzle to unlock its rating, tactical themes, and Lichess analysis link.',
                  style: TextStyle(fontSize: 12.5, color: cs.onSurfaceVariant),
                ),
              ],
            ],
          ),
        );
      },
    ),
  );
}

class _FeedbackCard extends StatelessWidget {
  const _FeedbackCard({
    required this.controller,
    required this.onOpenFilter,
    required this.onOpenMistakes,
  });

  final PuzzleController controller;
  final VoidCallback onOpenFilter;
  final VoidCallback onOpenMistakes;

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final fb = controller.feedback;
    final puzzle = controller.puzzle;
    final objective = puzzle != null
        ? getObjectiveText(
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
          tint = cs.primary;
        case FeedbackTone.neutral:
          tint = cs.primary;
      }
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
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
          Container(
            width: 30,
            height: 30,
            decoration: BoxDecoration(
              color: controller.playerSide == Side.white
                  ? BarakaColors.warmIvory
                  : BarakaColors.darkCharcoal,
              borderRadius: BorderRadius.circular(9),
              border: Border.all(color: cs.primary.withValues(alpha: 0.35)),
            ),
            alignment: Alignment.center,
            child: Text(
              controller.playerSide == Side.white ? '♔' : '♚',
              style: TextStyle(
                fontSize: 17,
                height: 1,
                color: controller.playerSide == Side.white
                    ? BarakaColors.darkCharcoal
                    : BarakaColors.warmIvory,
              ),
            ),
          ),
          const SizedBox(width: 9),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  controller.isAnalyzing ? 'Analysis Sandbox' : fb.title,
                  style: TextStyle(
                    fontWeight: FontWeight.w700,
                    fontSize: 12.5,
                    color: cs.onSurface,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                Text(
                  controller.isAnalyzing
                      ? 'Move pieces freely for both sides'
                      : (controller.isCompleted
                          ? (fb.detail ?? objective)
                          : (fb.detail != null ? '$objective · ${fb.detail}' : objective)),
                  style: TextStyle(fontSize: 11, color: cs.onSurfaceVariant),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),
          if (fb.ratingDelta != null && !controller.isAnalyzing)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
              decoration: BoxDecoration(
                color: (fb.ratingDelta! >= 0
                        ? BarakaColors.success
                        : BarakaColors.error)
                    .withValues(alpha: 0.18),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Text(
                fb.ratingDelta! >= 0 ? '+${fb.ratingDelta}' : '${fb.ratingDelta}',
                style: TextStyle(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w800,
                  color: fb.ratingDelta! >= 0
                      ? BarakaColors.success
                      : BarakaColors.error,
                ),
              ),
            ),
          if (controller.mode == TrainingMode.custom)
            IconButton(
              visualDensity: VisualDensity.compact,
              padding: EdgeInsets.zero,
              constraints: const BoxConstraints(minWidth: 32, minHeight: 32),
              tooltip: 'Edit filters',
              icon: Icon(Icons.filter_alt_rounded, size: 18, color: cs.primary),
              onPressed: onOpenFilter,
            ),
          if (controller.mode == TrainingMode.mistakes)
            IconButton(
              visualDensity: VisualDensity.compact,
              padding: EdgeInsets.zero,
              constraints: const BoxConstraints(minWidth: 32, minHeight: 32),
              tooltip: 'Open mistakes queue',
              icon: const Icon(Icons.list_alt_rounded, size: 18, color: BarakaColors.error),
              onPressed: onOpenMistakes,
            ),
          IconButton(
            visualDensity: VisualDensity.compact,
            padding: EdgeInsets.zero,
            constraints: const BoxConstraints(minWidth: 32, minHeight: 32),
            tooltip: 'Flip board',
            icon: Icon(Icons.swap_vert_rounded, size: 18, color: cs.onSurfaceVariant),
            onPressed: controller.flipBoard,
          ),
        ],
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
    final puzzle = controller.puzzle;
    final fenParts = puzzle != null ? puzzle.fen.split(' ') : const <String>[];
    final initWhite = fenParts.length < 2 || fenParts[1] != 'b';
    final initFullMove = fenParts.length >= 6 ? (int.tryParse(fenParts[5]) ?? 1) : 1;

    String formatNodeMove(PlyNode node) {
      final plyIdx = node.ply - 1;
      final startHalf = (math.max(1, initFullMove) - 1) * 2 + (initWhite ? 0 : 1);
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
          // Horizontal move list (never vertically scrollable)
          Expanded(
            child: controller.isAnalyzing
                ? (controller.analysisMoves.isEmpty
                    ? Text(
                        'Analysis: play any legal move…',
                        style: TextStyle(fontSize: 11.5, color: cs.onSurfaceVariant),
                        overflow: TextOverflow.ellipsis,
                      )
                    : ListView.separated(
                        scrollDirection: Axis.horizontal,
                        itemCount: controller.analysisMoves.length,
                        separatorBuilder: (_, _) => const SizedBox(width: 5),
                        itemBuilder: (_, i) {
                          final m = controller.analysisMoves[i];
                          final showBlackDots = m.side == Side.black &&
                              (i == 0 || controller.analysisMoves[i - 1].side != Side.white);
                          final label = m.side == Side.white
                              ? '${m.moveNumber}.${m.san}'
                              : (showBlackDots ? '${m.moveNumber}…${m.san}' : m.san);
                          return Center(
                            child: Container(
                              padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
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
                        'Setting up puzzle…',
                        style: TextStyle(fontSize: 11.5, color: cs.onSurfaceVariant),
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
                                padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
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
                                    color: active ? cs.onPrimary : cs.onSurface,
                                  ),
                                ),
                              ),
                            ),
                          );
                        },
                      )),
          ),
          const SizedBox(width: 4),
          if (controller.isAnalyzing) ...[
            IconButton(
              visualDensity: VisualDensity.compact,
              padding: EdgeInsets.zero,
              constraints: const BoxConstraints(minWidth: 30, minHeight: 30),
              tooltip: 'Undo analysis move',
              icon: const Icon(Icons.undo_rounded, size: 18),
              onPressed: controller.analysisMoves.isEmpty ? null : controller.undoAnalysisMove,
            ),
            IconButton(
              visualDensity: VisualDensity.compact,
              padding: EdgeInsets.zero,
              constraints: const BoxConstraints(minWidth: 30, minHeight: 30),
              tooltip: 'Reset analysis',
              icon: const Icon(Icons.restart_alt_rounded, size: 18),
              onPressed: controller.analysisMoves.isEmpty ? null : controller.resetAnalysis,
            ),
          ] else ...[
            if (controller.isViewingHistory)
              Padding(
                padding: const EdgeInsets.only(right: 2),
                child: InkWell(
                  borderRadius: BorderRadius.circular(10),
                  onTap: () => controller.goToPly(controller.currentPly),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(
                      color: cs.primary,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Text(
                      'Resume',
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
              constraints: const BoxConstraints(minWidth: 28, minHeight: 30),
              tooltip: 'Previous move',
              icon: const Icon(Icons.chevron_left_rounded, size: 20),
              onPressed: controller.viewPly > 0
                  ? () => controller.goToPly(controller.viewPly - 1)
                  : null,
            ),
            IconButton(
              visualDensity: VisualDensity.compact,
              padding: EdgeInsets.zero,
              constraints: const BoxConstraints(minWidth: 28, minHeight: 30),
              tooltip: 'Next move',
              icon: const Icon(Icons.chevron_right_rounded, size: 20),
              onPressed: controller.viewPly < controller.maxReplayPly
                  ? () => controller.goToPly(controller.viewPly + 1)
                  : null,
            ),
          ],
          if (controller.puzzle != null)
            IconButton(
              visualDensity: VisualDensity.compact,
              padding: EdgeInsets.zero,
              constraints: const BoxConstraints(minWidth: 30, minHeight: 30),
              tooltip: 'Puzzle themes & details',
              icon: Icon(
                controller.isCompleted
                    ? Icons.label_important_rounded
                    : Icons.more_horiz_rounded,
                size: 18,
                color: controller.isCompleted ? cs.primary : cs.onSurfaceVariant,
              ),
              onPressed: onOpenPuzzleInfo,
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
              label: controller.hintLevel == 1 ? 'Move' : 'Hint',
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
              label: 'Retry',
              onTap: hasPuzzle ? controller.retryPuzzle : null,
            ),
          ),
          const SizedBox(width: 6),
          Expanded(
            child: done
                ? _BarButton(
                    icon: Icons.biotech_rounded,
                    label: 'Analyze',
                    highlighted: controller.isAnalyzing,
                    onTap: hasPuzzle ? controller.toggleAnalyze : null,
                  )
                : _BarButton(
                    icon: Icons.visibility_outlined,
                    iconColor: cs.primary,
                    label: 'Solution',
                    onTap: hasPuzzle ? controller.revealSolution : null,
                  ),
          ),
          const SizedBox(width: 6),
          Expanded(
            child: _BarButton(
              icon: done ? Icons.bar_chart_rounded : Icons.biotech_rounded,
              label: done ? 'Stats' : 'Analyze',
              highlighted: !done && controller.isAnalyzing,
              onTap: done
                  ? () => showStatsSheet(context, controller)
                  : (hasPuzzle ? controller.toggleAnalyze : null),
            ),
          ),
          const SizedBox(width: 6),
          Expanded(
            child: FilledButton(
              onPressed: () => controller.loadNextPuzzle(),
              style: FilledButton.styleFrom(
                backgroundColor: done ? cs.primary : cs.primaryContainer,
                foregroundColor: done ? cs.onPrimary : cs.onPrimaryContainer,
                padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 6),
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
                    done ? 'Next' : 'Skip',
                    style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w800),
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
                  color: highlighted
                      ? cs.primary
                      : (iconColor ?? cs.onSurface),
                ),
                const SizedBox(height: 2),
                Text(
                  label,
                  style: TextStyle(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w700,
                    color: highlighted ? cs.onPrimaryContainer : cs.onSurface,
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
