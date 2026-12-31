import 'package:dartchess/dartchess.dart';
import 'package:material_ui/material_ui.dart';
import '../l10n/app_strings.dart';
import '../models/puzzle.dart';
import '../state/puzzle_controller.dart';
import '../theme/app_theme.dart';
import '../widgets/barkok_mascot.dart';
import '../widgets/brand_logo.dart';
import 'sheets.dart';
import 'trainer_screen.dart';

class _RankInfo {
  const _RankInfo({
    required this.tierIndex,
    required this.nextMilestone,
    required this.progress,
  });

  final int tierIndex;
  final int nextMilestone;
  final double progress;
}

class _QuickDrill {
  const _QuickDrill({
    required this.id,
    required this.icon,
  });

  final String id;
  final IconData icon;
}

const _quickDrills = <_QuickDrill>[
  _QuickDrill(id: 'mateIn1', icon: Icons.bolt_rounded),
  _QuickDrill(id: 'mateIn2', icon: Icons.workspace_premium_rounded),
  _QuickDrill(id: 'fork', icon: Icons.call_split_rounded),
  _QuickDrill(id: 'pin', icon: Icons.push_pin_rounded),
  _QuickDrill(id: 'sacrifice', icon: Icons.local_fire_department_rounded),
  _QuickDrill(id: 'backRankMate', icon: Icons.shield_outlined),
  _QuickDrill(id: 'underPromotion', icon: Icons.auto_awesome_rounded),
  _QuickDrill(id: 'endgame', icon: Icons.flag_rounded),
];

_RankInfo _rankForRating(int rating) {
  const caps = [1000, 1200, 1400, 1600, 1800, 2000, 2400];
  for (var i = 0; i < caps.length; i++) {
    final cap = caps[i];
    if (rating < cap) {
      final floor = i == 0 ? 600 : caps[i - 1];
      final pct = ((rating - floor) / (cap - floor)).clamp(0.05, 1.0);
      return _RankInfo(tierIndex: i, nextMilestone: cap, progress: pct);
    }
  }
  return const _RankInfo(tierIndex: 6, nextMilestone: 2600, progress: 1.0);
}

String _formatCount(int n) {
  final s = n.toString();
  final buf = StringBuffer();
  for (var i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 == 0) buf.write(',');
    buf.write(s[i]);
  }
  return buf.toString();
}

({String id, int accuracy})? _weakestTheme(UserProgress progress) {
  ({String id, int accuracy, int total})? best;
  for (final entry in progress.themeStats.entries) {
    final total = entry.value.solved + entry.value.failed;
    if (total < 2) continue;
    final acc = ((entry.value.solved / total) * 100).round();
    if (best == null ||
        acc < best.accuracy ||
        (acc == best.accuracy && total > best.total)) {
      best = (id: entry.key, accuracy: acc, total: total);
    }
  }
  if (best == null) return null;
  return (id: best.id, accuracy: best.accuracy);
}

class LobbyScreen extends StatelessWidget {
  const LobbyScreen({super.key, required this.controller});

  final PuzzleController controller;

  void _openTrainer(
    BuildContext context, {
    TrainingMode? mode,
    String? themeId,
    bool openFilterOnStart = false,
    bool openMistakesOnStart = false,
  }) {
    if (themeId != null) {
      controller.practiceTheme(themeId);
    } else if (mode != null && controller.mode != mode) {
      controller.switchMode(mode);
    }
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => TrainerScreen(
          controller: controller,
          openFilterOnStart: openFilterOnStart,
          openMistakesOnStart: openMistakesOnStart,
        ),
      ),
    );
  }

  void _cycleLanguage() {
    const langs = AppLanguage.values;
    final nextIdx = (langs.indexOf(controller.language) + 1) % langs.length;
    controller.setLanguage(langs[nextIdx]);
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: controller,
      builder: (context, _) {
        final cs = Theme.of(context).colorScheme;
        final isDark = Theme.of(context).brightness == Brightness.dark;
        final s = controller.strings;
        final progress = controller.progress;
        final settings = progress.settings;
        final palette = paletteForId(settings.boardTheme);
        final pieceAssets = pieceAssetsForId(settings.pieceTheme);
        final rank = _rankForRating(progress.rating);
        final attempts = progress.totalSolved + progress.totalFailed;
        final accuracy = attempts > 0
            ? ((progress.totalSolved / attempts) * 100).round()
            : null;
        final solvedToday = controller.solvedTodayCount;
        const dailyGoal = 3;
        final mistakeCount = progress.mistakeQueue.length;
        final weakest = _weakestTheme(progress);
        final totalPuzzles = controller.manifest?.totalPuzzles ?? 12201;
        final gold = BarakaColors.goldFor(context);

        return Scaffold(
          appBar: AppBar(
            toolbarHeight: 56,
            titleSpacing: 16,
            title: Row(
              children: [
                const BarakaBrandLogo(size: 30),
                const SizedBox(width: 9),
                Flexible(
                  child: RichText(
                    overflow: TextOverflow.ellipsis,
                    text: TextSpan(
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.w800,
                            letterSpacing: -0.3,
                            fontSize: 17.5,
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
            actions: [
              // 1-Tap EN / FR / AR Language Pill
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 10),
                child: InkWell(
                  borderRadius: BorderRadius.circular(16),
                  onTap: _cycleLanguage,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                    decoration: BoxDecoration(
                      color: cs.primaryContainer,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: cs.primary.withValues(alpha: 0.3)),
                    ),
                    alignment: Alignment.center,
                    child: Text(
                      controller.language.shortBadge,
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                        color: cs.primary,
                      ),
                    ),
                  ),
                ),
              ),
              IconButton(
                tooltip: isDark ? s.lightLabel : s.darkLabel,
                icon: Icon(
                  isDark ? Icons.light_mode_outlined : Icons.dark_mode_outlined,
                  size: 20,
                ),
                onPressed: () {
                  controller.updateSettings(
                    settings.copyWith(
                      themeMode: isDark
                          ? AppThemePreference.light
                          : AppThemePreference.dark,
                    ),
                  );
                },
              ),
              IconButton(
                tooltip: s.statsBtn,
                icon: const Icon(Icons.bar_chart_rounded, size: 21),
                onPressed: () => showStatsSheet(context, controller),
              ),
              IconButton(
                tooltip: s.settingsSheetTitle,
                icon: const Icon(Icons.tune_rounded, size: 20),
                onPressed: () => showSettingsSheet(context, controller),
              ),
              IconButton(
                tooltip: s.appFullName,
                icon: const Icon(Icons.info_outline_rounded, size: 20),
                onPressed: () => showAboutBarakaSheet(context, controller),
              ),
            ],
          ),
          body: SafeArea(
            top: false,
            child: ListView(
              padding: const EdgeInsets.fromLTRB(16, 10, 16, 28),
              children: [
                // 1. Forest Emerald Hero Banner Card with Coach Barkok
                Container(
                  padding: const EdgeInsets.all(18),
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                      colors: isDark
                          ? const [
                              BarakaColors.darkSurface,
                              BarakaColors.darkPrimaryContainer,
                            ]
                          : const [
                              BarakaColors.lightSurface,
                              BarakaColors.softSage,
                            ],
                    ),
                    borderRadius: BorderRadius.circular(24),
                    border: Border.all(
                      color: cs.primary.withValues(alpha: isDark ? 0.28 : 0.2),
                    ),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          const BarkokMascot(
                            mood: BarkokMood.happy,
                            size: 68,
                          ),
                          const SizedBox(width: 14),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 9,
                                    vertical: 3,
                                  ),
                                  decoration: BoxDecoration(
                                    color: isDark
                                        ? BarakaColors.darkBg.withValues(alpha: 0.65)
                                        : BarakaColors.lightPaleGold,
                                    borderRadius: BorderRadius.circular(20),
                                    border: Border.all(
                                      color: gold.withValues(alpha: 0.35),
                                    ),
                                  ),
                                  child: Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      Icon(Icons.workspace_premium_rounded,
                                          size: 13, color: gold),
                                      const SizedBox(width: 4),
                                      Flexible(
                                        child: Text(
                                          s.rankTitle(rank.tierIndex).toUpperCase(),
                                          style: TextStyle(
                                            fontSize: 10,
                                            fontWeight: FontWeight.w800,
                                            letterSpacing: 0.5,
                                            color: gold,
                                          ),
                                          overflow: TextOverflow.ellipsis,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                const SizedBox(height: 6),
                                Row(
                                  crossAxisAlignment: CrossAxisAlignment.baseline,
                                  textBaseline: TextBaseline.alphabetic,
                                  children: [
                                    Text(
                                      '${progress.rating}',
                                      style: TextStyle(
                                        fontSize: 34,
                                        fontWeight: FontWeight.w900,
                                        height: 1.0,
                                        letterSpacing: -1,
                                        color: cs.onSurface,
                                        fontFeatures: const [
                                          FontFeature.tabularFigures()
                                        ],
                                      ),
                                    ),
                                    const SizedBox(width: 6),
                                    Text(
                                      'Elo',
                                      style: TextStyle(
                                        fontSize: 13,
                                        fontWeight: FontWeight.w700,
                                        color: cs.onSurfaceVariant,
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 6),
                                ClipRRect(
                                  borderRadius: BorderRadius.circular(6),
                                  child: LinearProgressIndicator(
                                    value: rank.progress,
                                    minHeight: 6,
                                    backgroundColor:
                                        cs.surfaceContainerHigh.withValues(alpha: 0.7),
                                    valueColor: AlwaysStoppedAnimation(cs.primary),
                                  ),
                                ),
                                const SizedBox(height: 3),
                                Text(
                                  s.nextRankAt(rank.nextMilestone),
                                  style: TextStyle(
                                    fontSize: 10.5,
                                    fontWeight: FontWeight.w600,
                                    color: cs.onSurfaceVariant,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),

                      // Primary CTA
                      SizedBox(
                        width: double.infinity,
                        height: 48,
                        child: FilledButton.icon(
                          onPressed: () =>
                              _openTrainer(context, mode: TrainingMode.rated),
                          icon: const Icon(Icons.play_arrow_rounded, size: 22),
                          label: Text(
                            controller.puzzle != null
                                ? s.playRatedCta
                                : s.startRatedCta,
                            style: const TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),

                      // 3 Compact Stats Tiles (Daily Goal = 3 puzzles for Barkok notification streak!)
                      Row(
                        children: [
                          Expanded(
                            child: _MiniStatBox(
                              icon: Icons.local_fire_department_rounded,
                              iconColor: gold,
                              value: '${progress.streak}',
                              label: s.streakBest(progress.bestStreak),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: _MiniStatBox(
                              icon: Icons.verified_rounded,
                              iconColor: cs.primary,
                              value: accuracy != null ? '$accuracy%' : '—',
                              label: s.solvedCount(progress.totalSolved),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: _MiniStatBox(
                              icon: solvedToday >= dailyGoal
                                  ? Icons.check_circle_rounded
                                  : Icons.notifications_active_rounded,
                              iconColor: solvedToday >= dailyGoal
                                  ? BarakaColors.success
                                  : gold,
                              value: '$solvedToday/$dailyGoal',
                              label: s.todayLabel,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),

                const SizedBox(height: 22),

                // 2. Training Modes Section
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      s.trainingModesHeading,
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.7,
                        color: cs.onSurfaceVariant,
                      ),
                    ),
                    Text(
                      s.verifiedPuzzlesCount(_formatCount(totalPuzzles)),
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                        color: cs.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),

                _ModeArenaCard(
                  icon: Icons.emoji_events_rounded,
                  accent: cs.primary,
                  title: s.ratedArenaTitle,
                  subtitle: s.ratedArenaSubtitle(progress.rating),
                  badgeText: '~${progress.rating} Elo',
                  onTap: () => _openTrainer(context, mode: TrainingMode.rated),
                ),
                const SizedBox(height: 10),
                _ModeArenaCard(
                  icon: Icons.filter_list_rounded,
                  accent:
                      isDark ? BarakaColors.darkLightGreen : BarakaColors.sageGreen,
                  title: s.themesArenaTitle,
                  subtitle: s.themesArenaSubtitle,
                  badgeText: s.motifsBadge,
                  onTap: () => _openTrainer(
                    context,
                    mode: TrainingMode.custom,
                    openFilterOnStart: true,
                  ),
                ),
                const SizedBox(height: 10),
                _ModeArenaCard(
                  icon: Icons.replay_rounded,
                  accent: mistakeCount > 0 ? BarakaColors.error : gold,
                  title: s.mistakesArenaTitle,
                  subtitle: weakest != null
                      ? s.mistakesFocus(
                          s.motif(weakest.id).label,
                          weakest.accuracy,
                        )
                      : s.mistakesArenaDefault,
                  badgeText: s.queuedBadge(mistakeCount),
                  badgeWarning: mistakeCount > 0,
                  onTap: () {
                    if (mistakeCount > 0) {
                      _openTrainer(context, mode: TrainingMode.mistakes);
                    } else {
                      showMistakesSheet(context, controller);
                    }
                  },
                ),

                const SizedBox(height: 22),

                // 3. Quick-Launch Tactical Drills
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      children: [
                        Icon(Icons.bolt_rounded, size: 16, color: gold),
                        const SizedBox(width: 4),
                        Text(
                          s.quickDrillsHeading,
                          style: TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w800,
                            letterSpacing: 0.7,
                            color: cs.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
                    InkWell(
                      borderRadius: BorderRadius.circular(8),
                      onTap: () => _openTrainer(
                        context,
                        mode: TrainingMode.custom,
                        openFilterOnStart: true,
                      ),
                      child: Padding(
                        padding:
                            const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        child: Text(
                          s.all25Link,
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: cs.primary,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),

                GridView.builder(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  itemCount: _quickDrills.length,
                  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: 2,
                    mainAxisSpacing: 10,
                    crossAxisSpacing: 10,
                    childAspectRatio: 2.15,
                  ),
                  itemBuilder: (context, index) {
                    final drill = _quickDrills[index];
                    final count = controller.manifest?.themes[drill.id];
                    final stat = progress.themeStats[drill.id];
                    final total = stat != null ? stat.solved + stat.failed : 0;
                    final acc = total > 0
                        ? ((stat!.solved / total) * 100).round()
                        : null;

                    return Material(
                      color: cs.surface,
                      borderRadius: BorderRadius.circular(16),
                      child: InkWell(
                        borderRadius: BorderRadius.circular(16),
                        onTap: () => _openTrainer(context, themeId: drill.id),
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 9,
                          ),
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(color: cs.outlineVariant),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Row(
                                children: [
                                  Icon(drill.icon, size: 14, color: cs.primary),
                                  const Spacer(),
                                  if (acc != null)
                                    Text(
                                      '$acc%',
                                      style: TextStyle(
                                        fontSize: 10.5,
                                        fontWeight: FontWeight.w800,
                                        color: gold,
                                      ),
                                    )
                                  else if (count != null)
                                    Text(
                                      _formatCount(count),
                                      style: TextStyle(
                                        fontSize: 10.5,
                                        fontWeight: FontWeight.w600,
                                        color: cs.onSurfaceVariant,
                                      ),
                                    ),
                                ],
                              ),
                              const SizedBox(height: 5),
                              Text(
                                s.motif(drill.id).label,
                                style: TextStyle(
                                  fontSize: 13,
                                  fontWeight: FontWeight.w800,
                                  color: cs.onSurface,
                                ),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ],
                          ),
                        ),
                      ),
                    );
                  },
                ),

                const SizedBox(height: 18),

                // 4. Visual Board & Live Piece Preview Customize Card
                InkWell(
                  borderRadius: BorderRadius.circular(18),
                  onTap: () => showSettingsSheet(context, controller),
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 14, vertical: 12),
                    decoration: BoxDecoration(
                      color: cs.surface,
                      borderRadius: BorderRadius.circular(18),
                      border: Border.all(color: cs.outlineVariant),
                    ),
                    child: Row(
                      children: [
                        // Mini live board + actual piece graphic preview!
                        ClipRRect(
                          borderRadius: BorderRadius.circular(8),
                          child: SizedBox(
                            width: 38,
                            height: 38,
                            child: ColoredBox(
                              color: palette.dark,
                              child: Padding(
                                padding: const EdgeInsets.all(3),
                                child: Image(
                                  image: pieceAssets[PieceKind.whiteKnight]!,
                                  fit: BoxFit.contain,
                                ),
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 11),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                s.boardOfflineFooter(
                                  '${s.boardPaletteName(palette.id.name)} · ${s.pieceSetName(settings.pieceTheme.name)}',
                                ),
                                style: TextStyle(
                                  fontSize: 12.5,
                                  fontWeight: FontWeight.w700,
                                  color: cs.onSurface,
                                ),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                              ),
                              Text(
                                '${s.coachName} · Lichess Open DB (CC0)',
                                style: TextStyle(
                                  fontSize: 11,
                                  color: cs.onSurfaceVariant,
                                ),
                              ),
                            ],
                          ),
                        ),
                        Text(
                          s.customizeBtn,
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w800,
                            color: cs.primary,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}

class _MiniStatBox extends StatelessWidget {
  const _MiniStatBox({
    required this.icon,
    required this.iconColor,
    required this.value,
    required this.label,
  });

  final IconData icon;
  final Color iconColor;
  final String value;
  final String label;

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 9),
      decoration: BoxDecoration(
        color: cs.surface.withValues(alpha: 0.85),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: cs.outlineVariant),
      ),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, size: 14, color: iconColor),
              const SizedBox(width: 4),
              Text(
                value,
                style: TextStyle(
                  fontSize: 14.5,
                  fontWeight: FontWeight.w900,
                  color: cs.onSurface,
                  fontFeatures: const [FontFeature.tabularFigures()],
                ),
              ),
            ],
          ),
          const SizedBox(height: 2),
          Text(
            label,
            style: TextStyle(
              fontSize: 10,
              fontWeight: FontWeight.w600,
              color: cs.onSurfaceVariant,
            ),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
        ],
      ),
    );
  }
}

class _ModeArenaCard extends StatelessWidget {
  const _ModeArenaCard({
    required this.icon,
    required this.accent,
    required this.title,
    required this.subtitle,
    required this.badgeText,
    required this.onTap,
    this.badgeWarning = false,
  });

  final IconData icon;
  final Color accent;
  final String title;
  final String subtitle;
  final String badgeText;
  final VoidCallback onTap;
  final bool badgeWarning;

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Material(
      color: cs.surface,
      borderRadius: BorderRadius.circular(18),
      child: InkWell(
        borderRadius: BorderRadius.circular(18),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: cs.outlineVariant),
          ),
          child: Row(
            children: [
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: accent.withValues(alpha: 0.14),
                  borderRadius: BorderRadius.circular(13),
                ),
                child: Icon(icon, size: 22, color: accent),
              ),
              const SizedBox(width: 13),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            title,
                            style: TextStyle(
                              fontSize: 14.5,
                              fontWeight: FontWeight.w800,
                              color: cs.onSurface,
                            ),
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 2.5,
                          ),
                          decoration: BoxDecoration(
                            color: (badgeWarning ? BarakaColors.error : accent)
                                .withValues(alpha: 0.14),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Text(
                            badgeText,
                            style: TextStyle(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w800,
                              color: badgeWarning ? BarakaColors.error : accent,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 4),
                    Text(
                      subtitle,
                      style: TextStyle(
                        fontSize: 12,
                        color: cs.onSurfaceVariant,
                        height: 1.35,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
