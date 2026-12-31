import 'package:material_ui/material_ui.dart';
import '../data/theme_catalog.dart';
import '../models/puzzle.dart';
import '../state/puzzle_controller.dart';
import '../theme/app_theme.dart';
import '../widgets/brand_logo.dart';
import 'sheets.dart';
import 'trainer_screen.dart';

class _RankInfo {
  const _RankInfo({
    required this.title,
    required this.nextMilestone,
    required this.progress,
  });

  final String title;
  final int nextMilestone;
  final double progress;
}

class _QuickDrill {
  const _QuickDrill({
    required this.id,
    required this.tag,
    required this.icon,
  });

  final String id;
  final String tag;
  final IconData icon;
}

const _quickDrills = <_QuickDrill>[
  _QuickDrill(id: 'mateIn1', tag: 'Fast Finish', icon: Icons.bolt_rounded),
  _QuickDrill(id: 'mateIn2', tag: 'Checkmate', icon: Icons.workspace_premium_rounded),
  _QuickDrill(id: 'fork', tag: 'Double Attack', icon: Icons.call_split_rounded),
  _QuickDrill(id: 'pin', tag: 'Tactical Bind', icon: Icons.push_pin_rounded),
  _QuickDrill(id: 'sacrifice', tag: 'Brilliancy', icon: Icons.local_fire_department_rounded),
  _QuickDrill(id: 'backRankMate', tag: 'King Trap', icon: Icons.shield_outlined),
  _QuickDrill(id: 'skewer', tag: 'Line Tactic', icon: Icons.trending_flat_rounded),
  _QuickDrill(id: 'endgame', tag: 'Precision', icon: Icons.flag_rounded),
];

_RankInfo _rankForRating(int rating) {
  const tiers = [
    (1000, 'Apprentice'),
    (1200, 'Club Challenger'),
    (1400, 'Tactical Striker'),
    (1600, 'Sharp Tactician'),
    (1800, 'Candidate Master'),
    (2000, 'Master Vision'),
    (2400, 'Grandmaster Eye'),
  ];
  for (var i = 0; i < tiers.length; i++) {
    final (cap, title) = tiers[i];
    if (rating < cap) {
      final floor = i == 0 ? 600 : tiers[i - 1].$1;
      final pct = ((rating - floor) / (cap - floor)).clamp(0.05, 1.0);
      return _RankInfo(title: title, nextMilestone: cap, progress: pct);
    }
  }
  return const _RankInfo(title: 'Grandmaster Eye', nextMilestone: 2600, progress: 1.0);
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

int _solvedToday(UserProgress progress) {
  final now = DateTime.now();
  final cutoff = DateTime(now.year, now.month, now.day).millisecondsSinceEpoch;
  return progress.solvedIds.values.where((r) => r.solvedAt >= cutoff).length;
}

({String id, int accuracy})? _weakestTheme(UserProgress progress) {
  ({String id, int accuracy, int total})? best;
  for (final entry in progress.themeStats.entries) {
    final total = entry.value.solved + entry.value.failed;
    if (total < 2) continue;
    final acc = ((entry.value.solved / total) * 100).round();
    if (best == null || acc < best.accuracy || (acc == best.accuracy && total > best.total)) {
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

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: controller,
      builder: (context, _) {
        final cs = Theme.of(context).colorScheme;
        final isDark = Theme.of(context).brightness == Brightness.dark;
        final progress = controller.progress;
        final settings = progress.settings;
        final palette = paletteForId(settings.boardTheme);
        final rank = _rankForRating(progress.rating);
        final attempts = progress.totalSolved + progress.totalFailed;
        final accuracy =
            attempts > 0 ? ((progress.totalSolved / attempts) * 100).round() : null;
        final solvedToday = _solvedToday(progress);
        const dailyGoal = 10;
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
                const BarakaBrandLogo(size: 32),
                const SizedBox(width: 10),
                RichText(
                  text: TextSpan(
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.3,
                          fontSize: 18,
                        ),
                    children: [
                      TextSpan(text: 'baraka', style: TextStyle(color: cs.onSurface)),
                      TextSpan(text: '.chess', style: TextStyle(color: cs.primary)),
                    ],
                  ),
                ),
              ],
            ),
            actions: [
              IconButton(
                tooltip: isDark ? 'Switch to light mode' : 'Switch to dark mode',
                icon: Icon(
                  isDark ? Icons.light_mode_outlined : Icons.dark_mode_outlined,
                  size: 21,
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
                tooltip: 'Stats & Backup',
                icon: const Icon(Icons.bar_chart_rounded, size: 22),
                onPressed: () => showStatsSheet(context, controller),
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
            child: ListView(
              padding: const EdgeInsets.fromLTRB(16, 10, 16, 28),
              children: [
                // 1. Forest Emerald Hero Banner Card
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
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: isDark ? 0.3 : 0.06),
                        blurRadius: 18,
                        offset: const Offset(0, 8),
                      ),
                    ],
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          const BarakaBrandLogo(size: 72, elevated: true),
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
                                      Text(
                                        rank.title.toUpperCase(),
                                        style: TextStyle(
                                          fontSize: 10,
                                          fontWeight: FontWeight.w800,
                                          letterSpacing: 0.6,
                                          color: gold,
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
                                  'Next rank at ${rank.nextMilestone} Elo',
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
                      const SizedBox(height: 16),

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
                                ? 'Play Rated Puzzles'
                                : 'Start Rated Training',
                            style: const TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),

                      // 3 Compact Stats Tiles
                      Row(
                        children: [
                          Expanded(
                            child: _MiniStatBox(
                              icon: Icons.local_fire_department_rounded,
                              iconColor: gold,
                              value: '${progress.streak}',
                              label: 'Streak · Best ${progress.bestStreak}',
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: _MiniStatBox(
                              icon: Icons.verified_rounded,
                              iconColor: cs.primary,
                              value: accuracy != null ? '$accuracy%' : '—',
                              label: '${progress.totalSolved} Solved',
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: _MiniStatBox(
                              icon: Icons.today_rounded,
                              iconColor: cs.primary,
                              value: '$solvedToday/$dailyGoal',
                              label: 'Today',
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
                      'TRAINING MODES',
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.9,
                        color: cs.onSurfaceVariant,
                      ),
                    ),
                    Text(
                      '${_formatCount(totalPuzzles)} verified puzzles',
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
                  title: 'Rated Adaptive',
                  subtitle:
                      'Elo-matched puzzles around ${progress.rating} that scale with every solve.',
                  badgeText: '~${progress.rating} Elo',
                  onTap: () => _openTrainer(context, mode: TrainingMode.rated),
                ),
                const SizedBox(height: 10),
                _ModeArenaCard(
                  icon: Icons.filter_list_rounded,
                  accent: isDark ? BarakaColors.darkLightGreen : BarakaColors.sageGreen,
                  title: 'Themes & Rating Lab',
                  subtitle:
                      'Train specific tactical patterns and custom rating bands on demand.',
                  badgeText: '25 Motifs',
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
                  title: 'Mistake Review',
                  subtitle: weakest != null
                      ? 'Focus opportunity: ${getThemeLabel(weakest.id)} (${weakest.accuracy}% accuracy).'
                      : 'Retry missed puzzles until every pattern becomes instinct.',
                  badgeText: mistakeCount > 0 ? '$mistakeCount queued' : 'All clear',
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
                          'QUICK-LAUNCH DRILLS',
                          style: TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w800,
                            letterSpacing: 0.9,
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
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        child: Text(
                          'All 25 →',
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
                    final acc =
                        total > 0 ? ((stat!.solved / total) * 100).round() : null;

                    return Material(
                      color: cs.surface,
                      borderRadius: BorderRadius.circular(16),
                      child: InkWell(
                        borderRadius: BorderRadius.circular(16),
                        onTap: () => _openTrainer(context, themeId: drill.id),
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 10,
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
                                  const SizedBox(width: 5),
                                  Expanded(
                                    child: Text(
                                      drill.tag.toUpperCase(),
                                      style: TextStyle(
                                        fontSize: 9.5,
                                        fontWeight: FontWeight.w800,
                                        letterSpacing: 0.4,
                                        color: cs.primary,
                                      ),
                                      overflow: TextOverflow.ellipsis,
                                    ),
                                  ),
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
                                getThemeLabel(drill.id),
                                style: TextStyle(
                                  fontSize: 13.5,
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

                // 4. Board Appearance & Offline Craft Footer Card
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                  decoration: BoxDecoration(
                    color: cs.surface,
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(color: cs.outlineVariant),
                  ),
                  child: Row(
                    children: [
                      ClipRRect(
                        borderRadius: BorderRadius.circular(6),
                        child: SizedBox(
                          width: 28,
                          height: 28,
                          child: Column(
                            children: [
                              Expanded(
                                child: Row(
                                  children: [
                                    Expanded(child: ColoredBox(color: palette.light)),
                                    Expanded(child: ColoredBox(color: palette.dark)),
                                  ],
                                ),
                              ),
                              Expanded(
                                child: Row(
                                  children: [
                                    Expanded(child: ColoredBox(color: palette.dark)),
                                    Expanded(child: ColoredBox(color: palette.light)),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(width: 11),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              '${palette.label} Board · Offline Ready',
                              style: TextStyle(
                                fontSize: 12.5,
                                fontWeight: FontWeight.w700,
                                color: cs.onSurface,
                              ),
                            ),
                            Text(
                              'Lichess Open Database (CC0) · Zero ads',
                              style: TextStyle(
                                fontSize: 11,
                                color: cs.onSurfaceVariant,
                              ),
                            ),
                          ],
                        ),
                      ),
                      TextButton(
                        onPressed: () => showSettingsSheet(context, controller),
                        child: const Text(
                          'Customize',
                          style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
                        ),
                      ),
                    ],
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
                    const SizedBox(height: 3),
                    Text(
                      subtitle,
                      style: TextStyle(
                        fontSize: 12,
                        color: cs.onSurfaceVariant,
                        height: 1.3,
                      ),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 6),
              Icon(
                Icons.chevron_right_rounded,
                size: 20,
                color: cs.onSurfaceVariant,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
