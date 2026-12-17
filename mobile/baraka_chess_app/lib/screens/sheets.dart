import 'dart:math' as math;
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';
import '../data/theme_catalog.dart';
import '../models/puzzle.dart';
import '../services/progress_storage.dart';
import '../state/puzzle_controller.dart';
import '../theme/app_theme.dart';
import '../widgets/brand_logo.dart';

const String kBarakaWebUrl = 'https://mohammed-el-baraka.github.io/baraka.chess/';
const String kLichessPuzzlesUrl = 'https://database.lichess.org/#puzzles';

// =========================================================================
// 1. Theme & Rating Filter Sheet
// =========================================================================
void showFilterSheet(BuildContext context, PuzzleController controller) {
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    builder: (ctx) => _FilterSheetBody(controller: controller),
  );
}

class _FilterSheetBody extends StatefulWidget {
  const _FilterSheetBody({required this.controller});
  final PuzzleController controller;

  @override
  State<_FilterSheetBody> createState() => _FilterSheetBodyState();
}

class _FilterSheetBodyState extends State<_FilterSheetBody> {
  late List<String> _themes;
  late double _minRating;
  late double _maxRating;
  late bool _unseenOnly;

  @override
  void initState() {
    super.initState();
    final f = widget.controller.filter;
    _themes = List<String>.from(f.themes);
    _minRating = f.minRating.toDouble();
    _maxRating = f.maxRating.toDouble();
    _unseenOnly = f.unseenOnly;
  }

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final manifest = widget.controller.manifest;
    final minBound =
        manifest != null ? ((manifest.ratingMin ~/ 50) * 50).toDouble().clamp(400.0, 2000.0) : 600.0;
    final maxBound =
        manifest != null ? (((manifest.ratingMax + 49) ~/ 50) * 50).toDouble().clamp(1200.0, 3200.0) : 2400.0;

    final start = _minRating.clamp(minBound, maxBound - 50);
    final end = _maxRating.clamp(start + 50, maxBound);

    final availableThemes = manifest?.themes.keys.toSet() ??
        kThemeCatalog.map((t) => t.id).toSet();

    return DraggableScrollableSheet(
      initialChildSize: 0.85,
      maxChildSize: 0.94,
      minChildSize: 0.5,
      expand: false,
      builder: (context, scrollController) => Column(
        children: [
          _SheetHeader(
            icon: Icons.filter_list_rounded,
            title: 'Themes & Rating Filter',
            onClose: () => Navigator.pop(context),
          ),
          Expanded(
            child: ListView(
              controller: scrollController,
              padding: const EdgeInsets.all(16),
              children: [
                Text(
                  'RATING RANGE: ${start.round()} – ${end.round()}',
                  style: TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 0.6,
                    color: cs.primary,
                  ),
                ),
                RangeSlider(
                  values: RangeValues(start, end),
                  min: minBound,
                  max: maxBound,
                  divisions: math.max(1, ((maxBound - minBound) / 50).round()),
                  labels: RangeLabels('${start.round()}', '${end.round()}'),
                  onChanged: (values) {
                    setState(() {
                      _minRating = values.start;
                      _maxRating = values.end;
                    });
                  },
                ),
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Unseen puzzles only', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600)),
                  value: _unseenOnly,
                  onChanged: (v) => setState(() => _unseenOnly = v),
                ),
                const SizedBox(height: 8),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'TACTICAL THEMES${_themes.isNotEmpty ? ' (${_themes.length})' : ''}',
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.6,
                        color: cs.onSurfaceVariant,
                      ),
                    ),
                    if (_themes.isNotEmpty)
                      TextButton(
                        onPressed: () => setState(() => _themes.clear()),
                        child: const Text('Clear all', style: TextStyle(fontSize: 12)),
                      ),
                  ],
                ),
                const SizedBox(height: 6),
                for (final category in kThemeCategories) ...[
                  () {
                    final items = kThemeCatalog
                        .where((t) => t.category == category && availableThemes.contains(t.id))
                        .toList();
                    if (items.isEmpty) return const SizedBox.shrink();
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            category,
                            style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700),
                          ),
                          const SizedBox(height: 8),
                          Wrap(
                            spacing: 6,
                            runSpacing: 6,
                            children: items.map((item) {
                              final selected = _themes.contains(item.id);
                              final count = manifest?.themes[item.id];
                              return FilterChip(
                                selected: selected,
                                label: Text(
                                  count != null ? '${item.label} ($count)' : item.label,
                                  style: const TextStyle(fontSize: 12),
                                ),
                                onSelected: (on) {
                                  setState(() {
                                    if (on) {
                                      _themes.add(item.id);
                                    } else {
                                      _themes.remove(item.id);
                                    }
                                  });
                                },
                              );
                            }).toList(),
                          ),
                        ],
                      ),
                    );
                  }(),
                ],
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
            child: SizedBox(
              width: double.infinity,
              child: FilledButton(
                onPressed: () {
                  widget.controller.applyFilter(
                    FilterOptions(
                      themes: _themes,
                      minRating: start.round(),
                      maxRating: end.round(),
                      unseenOnly: _unseenOnly,
                    ),
                  );
                  Navigator.pop(context);
                },
                child: const Text('Start Practicing', style: TextStyle(fontWeight: FontWeight.w700)),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// =========================================================================
// 2. Mistakes & Weaknesses Sheet
// =========================================================================
void showMistakesSheet(BuildContext context, PuzzleController controller) {
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    builder: (ctx) => ListenableBuilder(
      listenable: controller,
      builder: (context, _) {
        final cs = Theme.of(context).colorScheme;
        final progress = controller.progress;
        final weakest = getWeakestThemes(progress);

        return DraggableScrollableSheet(
          initialChildSize: 0.78,
          maxChildSize: 0.92,
          minChildSize: 0.45,
          expand: false,
          builder: (context, scrollController) => Column(
            children: [
              _SheetHeader(
                icon: Icons.replay_rounded,
                iconColor: BarakaColors.error,
                title: 'Mistakes & Weaknesses',
                onClose: () => Navigator.pop(context),
              ),
              Expanded(
                child: ListView(
                  controller: scrollController,
                  padding: const EdgeInsets.all(16),
                  children: [
                    Text(
                      'WEAKEST TACTICAL THEMES',
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.6,
                        color: cs.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: 8),
                    if (weakest.isEmpty)
                      Card(
                        child: Padding(
                          padding: const EdgeInsets.all(14),
                          child: Text(
                            'Solve more puzzles to surface themes where your accuracy is lowest.',
                            style: TextStyle(fontSize: 12.5, color: cs.onSurfaceVariant),
                          ),
                        ),
                      )
                    else
                      ...weakest.map(
                        (item) => Card(
                          margin: const EdgeInsets.only(bottom: 8),
                          child: ListTile(
                            title: Text(
                              getThemeLabel(item.theme),
                              style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700),
                            ),
                            subtitle: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                const SizedBox(height: 4),
                                LinearProgressIndicator(
                                  value: item.accuracy / 100.0,
                                  color: BarakaColors.error,
                                  backgroundColor: cs.surfaceContainerHigh,
                                  borderRadius: BorderRadius.circular(4),
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  '${item.accuracy}% accuracy (${item.solved}/${item.solved + item.failed})',
                                  style: TextStyle(fontSize: 11.5, color: cs.onSurfaceVariant),
                                ),
                              ],
                            ),
                            trailing: FilledButton.tonal(
                              onPressed: () {
                                controller.practiceTheme(item.theme);
                                Navigator.pop(context);
                              },
                              child: const Text('Train'),
                            ),
                          ),
                        ),
                      ),
                    const SizedBox(height: 16),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'REVIEW QUEUE (${progress.mistakeQueue.length})',
                          style: TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w800,
                            letterSpacing: 0.6,
                            color: cs.onSurfaceVariant,
                          ),
                        ),
                        if (progress.mistakeQueue.isNotEmpty)
                          TextButton(
                            onPressed: controller.clearMistakeQueue,
                            child: const Text('Clear', style: TextStyle(color: BarakaColors.error)),
                          ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    if (progress.mistakeQueue.isEmpty)
                      Card(
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: Text(
                            'No missed puzzles waiting! Any puzzle you miss or reveal is queued here until solved cleanly.',
                            style: TextStyle(fontSize: 12.5, color: cs.onSurfaceVariant),
                          ),
                        ),
                      )
                    else
                      ...progress.mistakeQueue.map(
                        (item) => Card(
                          margin: const EdgeInsets.only(bottom: 8),
                          child: ListTile(
                            title: Text(
                              '#${item.puzzleId} · Rating ${item.rating}',
                              style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700),
                            ),
                            subtitle: Text(
                              item.themes.take(3).map(getThemeLabel).join(' · '),
                              style: TextStyle(fontSize: 11.5, color: cs.onSurfaceVariant),
                            ),
                            trailing: FilledButton(
                              onPressed: () {
                                controller.practiceSpecificMistake(
                                  item.puzzleId,
                                  item.rating,
                                );
                                Navigator.pop(context);
                              },
                              child: const Text('Retry'),
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    ),
  );
}

// =========================================================================
// 3. Stats & JSON Export / Import Backup Sheet
// =========================================================================
void showStatsSheet(BuildContext context, PuzzleController controller) {
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    builder: (ctx) => _StatsSheetBody(controller: controller),
  );
}

class _StatsSheetBody extends StatefulWidget {
  const _StatsSheetBody({required this.controller});
  final PuzzleController controller;

  @override
  State<_StatsSheetBody> createState() => _StatsSheetBodyState();
}

class _StatsSheetBodyState extends State<_StatsSheetBody> {
  bool _confirmReset = false;

  Future<void> _showExportDialog(BuildContext context) async {
    final json = exportProgressJson(widget.controller.progress);
    await Clipboard.setData(ClipboardData(text: json));
    if (!context.mounted) return;
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Export Progress JSON'),
        content: SizedBox(
          width: double.maxFinite,
          child: SingleChildScrollView(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                const Text(
                  'Copied to your clipboard! Compatible with baraka.chess web & Android.',
                  style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 10),
                SelectableText(
                  json,
                  style: const TextStyle(fontFamily: 'monospace', fontSize: 11),
                ),
              ],
            ),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Done'),
          ),
        ],
      ),
    );
  }

  Future<void> _showImportDialog(BuildContext context) async {
    final textCtrl = TextEditingController();
    String? err;
    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: const Text('Import Progress JSON'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Paste a baraka.chess JSON backup below:',
                style: TextStyle(fontSize: 12.5),
              ),
              const SizedBox(height: 8),
              TextField(
                controller: textCtrl,
                maxLines: 6,
                style: const TextStyle(fontFamily: 'monospace', fontSize: 11.5),
                decoration: InputDecoration(
                  hintText: '{"app":"baraka.chess","progress":{...}}',
                  border: const OutlineInputBorder(),
                  errorText: err,
                ),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Cancel'),
            ),
            FilledButton(
              onPressed: () {
                final res = validateImportedProgressJson(textCtrl.text);
                if (!res.ok) {
                  setDialogState(() => err = res.error);
                  return;
                }
                widget.controller.importProgress(res.progress!);
                Navigator.pop(ctx);
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(
                    content: Text(
                      'Imported cleanly (Rating ${res.progress!.rating}, ${res.progress!.totalSolved} solved)',
                    ),
                  ),
                );
              },
              child: const Text('Import'),
            ),
          ],
        ),
      ),
    );
    textCtrl.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.controller,
      builder: (context, _) {
        final cs = Theme.of(context).colorScheme;
        final p = widget.controller.progress;
        final total = p.totalSolved + p.totalFailed;
        final acc = total > 0 ? ((p.totalSolved / total) * 100).round() : 0;

        final themeEntries = p.themeStats.entries
            .where((e) => e.value.total > 0)
            .toList()
          ..sort((a, b) => b.value.total.compareTo(a.value.total));

        return DraggableScrollableSheet(
          initialChildSize: 0.84,
          maxChildSize: 0.94,
          minChildSize: 0.5,
          expand: false,
          builder: (context, scrollController) => Column(
            children: [
              _SheetHeader(
                icon: Icons.bar_chart_rounded,
                title: 'Progress & Backup',
                onClose: () => Navigator.pop(context),
              ),
              Expanded(
                child: ListView(
                  controller: scrollController,
                  padding: const EdgeInsets.all(16),
                  children: [
                    GridView.count(
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      crossAxisCount: 2,
                      mainAxisSpacing: 8,
                      crossAxisSpacing: 8,
                      childAspectRatio: 2.1,
                      children: [
                        _KpiTile(label: 'Rating', value: '${p.rating}', color: cs.primary),
                        _KpiTile(label: 'Accuracy', value: '$acc%', color: BarakaColors.success),
                        _KpiTile(label: 'Best Streak', value: '${p.bestStreak}', color: BarakaColors.goldFor(context)),
                        _KpiTile(label: 'Solved', value: '${p.totalSolved}', color: cs.primary),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(12),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Rated Progression (${p.ratingHistory.length} puzzles)',
                              style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: cs.onSurfaceVariant),
                            ),
                            const SizedBox(height: 10),
                            SizedBox(
                              height: 76,
                              width: double.infinity,
                              child: CustomPaint(
                                painter: _SparklinePainter(
                                  values: p.ratingHistory.isEmpty
                                      ? [p.rating]
                                      : p.ratingHistory.map((e) => e.rating).toList(),
                                  color: cs.primary,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 14),
                    Text(
                      'LOCAL BACKUP (JSON)',
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.6,
                        color: cs.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        FilledButton.icon(
                          onPressed: () => _showExportDialog(context),
                          icon: const Icon(Icons.download_rounded, size: 17),
                          label: const Text('Export JSON'),
                        ),
                        OutlinedButton.icon(
                          onPressed: () => _showImportDialog(context),
                          icon: const Icon(Icons.upload_rounded, size: 17),
                          label: const Text('Import JSON'),
                        ),
                        if (!_confirmReset)
                          TextButton(
                            onPressed: () => setState(() => _confirmReset = true),
                            child: const Text('Reset', style: TextStyle(color: BarakaColors.error)),
                          )
                        else
                          FilledButton(
                            style: FilledButton.styleFrom(backgroundColor: BarakaColors.error),
                            onPressed: () {
                              widget.controller.resetProgress();
                              setState(() => _confirmReset = false);
                            },
                            child: const Text('Confirm Reset'),
                          ),
                      ],
                    ),
                    if (themeEntries.isNotEmpty) ...[
                      const SizedBox(height: 18),
                      Text(
                        'THEME ACCURACY',
                        style: TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w800,
                          letterSpacing: 0.6,
                          color: cs.onSurfaceVariant,
                        ),
                      ),
                      const SizedBox(height: 8),
                      ...themeEntries.map(
                        (e) => Padding(
                          padding: const EdgeInsets.only(bottom: 8),
                          child: Row(
                            children: [
                              SizedBox(
                                width: 120,
                                child: Text(
                                  getThemeLabel(e.key),
                                  style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600),
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                              Expanded(
                                child: LinearProgressIndicator(
                                  value: e.value.accuracy / 100.0,
                                  color: e.value.accuracy >= 75
                                      ? BarakaColors.success
                                      : e.value.accuracy >= 50
                                          ? BarakaColors.goldFor(context)
                                          : BarakaColors.error,
                                  backgroundColor: cs.surfaceContainerHigh,
                                  borderRadius: BorderRadius.circular(4),
                                ),
                              ),
                              const SizedBox(width: 8),
                              Text(
                                '${e.value.accuracy}% (${e.value.solved}/${e.value.total})',
                                style: TextStyle(fontSize: 11.5, color: cs.onSurfaceVariant),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

// =========================================================================
// 4. Settings Sheet (M3 Theme, 6 Boards w/ Amethyst Default, Audio/Haptics, Shard URL)
// =========================================================================
void showSettingsSheet(BuildContext context, PuzzleController controller) {
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    builder: (ctx) => _SettingsSheetBody(controller: controller),
  );
}

class _SettingsSheetBody extends StatefulWidget {
  const _SettingsSheetBody({required this.controller});
  final PuzzleController controller;

  @override
  State<_SettingsSheetBody> createState() => _SettingsSheetBodyState();
}

class _SettingsSheetBodyState extends State<_SettingsSheetBody> {
  late final TextEditingController _urlCtrl;

  @override
  void initState() {
    super.initState();
    _urlCtrl = TextEditingController(
      text: widget.controller.progress.settings.customPuzzleBaseUrl,
    );
  }

  @override
  void dispose() {
    _urlCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.controller,
      builder: (context, _) {
        final cs = Theme.of(context).colorScheme;
        final s = widget.controller.progress.settings;
        final mf = widget.controller.manifest;

        return DraggableScrollableSheet(
          initialChildSize: 0.88,
          maxChildSize: 0.95,
          minChildSize: 0.5,
          expand: false,
          builder: (context, scrollController) => Column(
            children: [
              _SheetHeader(
                icon: Icons.tune_rounded,
                title: 'Board & App Settings',
                onClose: () => Navigator.pop(context),
              ),
              Expanded(
                child: ListView(
                  controller: scrollController,
                  padding: const EdgeInsets.all(16),
                  children: [
                    // Appearance Dark / Light
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text('Theme Mode', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13.5)),
                        SegmentedButton<AppThemePreference>(
                          showSelectedIcon: false,
                          segments: const [
                            ButtonSegment(
                              value: AppThemePreference.dark,
                              icon: Icon(Icons.dark_mode_rounded, size: 16),
                              label: Text('Dark'),
                            ),
                            ButtonSegment(
                              value: AppThemePreference.light,
                              icon: Icon(Icons.light_mode_rounded, size: 16),
                              label: Text('Light'),
                            ),
                          ],
                          selected: {s.themeMode},
                          onSelectionChanged: (sel) => widget.controller.updateSettings(
                            s.copyWith(themeMode: sel.first),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 18),

                    // Board Themes (Amethyst Default + 5 Classics)
                    Text(
                      'BOARD PALETTE',
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.6,
                        color: cs.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: 10),
                    GridView.count(
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      crossAxisCount: 3,
                      crossAxisSpacing: 8,
                      mainAxisSpacing: 8,
                      childAspectRatio: 1.35,
                      children: kBoardPalettes.map((p) {
                        final active = s.boardTheme == p.id;
                        return InkWell(
                          borderRadius: BorderRadius.circular(14),
                          onTap: () => widget.controller.updateSettings(
                            s.copyWith(boardTheme: p.id),
                          ),
                          child: Container(
                            padding: const EdgeInsets.all(8),
                            decoration: BoxDecoration(
                              color: active ? cs.primaryContainer : cs.surfaceContainerHigh,
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(
                                color: active ? cs.primary : cs.outlineVariant,
                                width: active ? 2 : 1,
                              ),
                            ),
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                SizedBox(
                                  width: 34,
                                  height: 34,
                                  child: ClipRRect(
                                    borderRadius: BorderRadius.circular(6),
                                    child: Column(
                                      children: [
                                        Expanded(
                                          child: Row(
                                            children: [
                                              Expanded(child: ColoredBox(color: p.light)),
                                              Expanded(child: ColoredBox(color: p.dark)),
                                            ],
                                          ),
                                        ),
                                        Expanded(
                                          child: Row(
                                            children: [
                                              Expanded(child: ColoredBox(color: p.dark)),
                                              Expanded(child: ColoredBox(color: p.light)),
                                            ],
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
                                const SizedBox(height: 6),
                                Text(
                                  p.label,
                                  style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700),
                                ),
                              ],
                            ),
                          ),
                        );
                      }).toList(),
                    ),
                    const SizedBox(height: 16),

                    // Piece Set
                    Text(
                      'PIECE STYLE',
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.6,
                        color: cs.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: 8),
                    SegmentedButton<PieceThemeId>(
                      showSelectedIcon: false,
                      segments: const [
                        ButtonSegment(value: PieceThemeId.cburnett, label: Text('Staunton')),
                        ButtonSegment(value: PieceThemeId.merida, label: Text('Merida')),
                        ButtonSegment(value: PieceThemeId.alpha, label: Text('Alpha')),
                      ],
                      selected: {s.pieceTheme},
                      onSelectionChanged: (sel) => widget.controller.updateSettings(
                        s.copyWith(pieceTheme: sel.first),
                      ),
                    ),
                    const SizedBox(height: 16),

                    // Gameplay & Audio/Haptics Toggles
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: const Text('Sound effects', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600)),
                      subtitle: const Text('Subtle synthesized move, check, and solve tones', style: TextStyle(fontSize: 11.5)),
                      value: s.soundEnabled,
                      onChanged: (v) => widget.controller.updateSettings(s.copyWith(soundEnabled: v)),
                    ),
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: const Text('Haptic feedback', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600)),
                      subtitle: const Text('Tactile response on moves, captures, and errors', style: TextStyle(fontSize: 11.5)),
                      value: s.hapticsEnabled,
                      onChanged: (v) => widget.controller.updateSettings(s.copyWith(hapticsEnabled: v)),
                    ),
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: const Text('Auto-advance on solve', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600)),
                      value: s.autoAdvance,
                      onChanged: (v) => widget.controller.updateSettings(s.copyWith(autoAdvance: v)),
                    ),
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: const Text('Show puzzle objective', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600)),
                      value: s.showObjectiveHint,
                      onChanged: (v) => widget.controller.updateSettings(s.copyWith(showObjectiveHint: v)),
                    ),
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: const Text('Show board coordinates', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600)),
                      value: s.showCoordinates,
                      onChanged: (v) => widget.controller.updateSettings(s.copyWith(showCoordinates: v)),
                    ),
                    const Divider(height: 28),

                    // Dataset Info & Optional External Shard URL
                    Text(
                      'OFFLINE & EXTERNAL PUZZLE SHARDS',
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.6,
                        color: cs.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: 8),
                    if (mf != null)
                      Text(
                        '${mf.totalPuzzles} puzzles indexed across ${mf.shards.length} shards (${widget.controller.loadedShardIds.length} loaded in memory)',
                        style: TextStyle(fontSize: 12, color: cs.onSurfaceVariant),
                      ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(
                          child: TextField(
                            controller: _urlCtrl,
                            keyboardType: TextInputType.url,
                            style: const TextStyle(fontSize: 12.5),
                            decoration: const InputDecoration(
                              isDense: true,
                              border: OutlineInputBorder(),
                              labelText: 'External Shard Base URL (optional)',
                              hintText: 'Leave empty for bundled offline puzzles',
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        FilledButton(
                          onPressed: () {
                            widget.controller.updateSettings(
                              s.copyWith(customPuzzleBaseUrl: _urlCtrl.text.trim()),
                            );
                            Navigator.pop(context);
                          },
                          child: const Text('Apply'),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

// =========================================================================
// 5. About Sheet (Lichess CC0 Credit + baraka.chess GitHub Pages Link)
// =========================================================================
void showAboutBarakaSheet(BuildContext context) {
  final cs = Theme.of(context).colorScheme;
  showModalBottomSheet<void>(
    context: context,
    useSafeArea: true,
    builder: (ctx) => Padding(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 28),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const BarakaBrandLogo(size: 46),
              const SizedBox(width: 14),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'baraka.chess',
                    style: Theme.of(context)
                        .textTheme
                        .titleLarge
                        ?.copyWith(fontWeight: FontWeight.w800),
                  ),
                  Text(
                    'Offline-First Chess Tactics Trainer · v1.0.0',
                    style: TextStyle(fontSize: 12, color: cs.onSurfaceVariant),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 16),
          Text(
            'Designed in Forest Green & Warm Ivory for fast, distraction-free tactical training on mobile and web. Zero accounts, zero ads, and zero tracking.',
            style: TextStyle(fontSize: 13, color: cs.onSurfaceVariant, height: 1.45),
          ),
          const SizedBox(height: 14),
          Card(
            margin: EdgeInsets.zero,
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Dataset Attribution',
                    style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Puzzle schema and training format inspired by and compatible with the Lichess Open Puzzle Database (Creative Commons CC0 Public Domain).',
                    style: TextStyle(fontSize: 12, color: cs.onSurfaceVariant),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 14),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              FilledButton.icon(
                onPressed: () => launchUrl(
                  Uri.parse(kBarakaWebUrl),
                  mode: LaunchMode.externalApplication,
                ),
                icon: const Icon(Icons.public_rounded, size: 17),
                label: const Text('Open baraka.chess Web'),
              ),
              OutlinedButton.icon(
                onPressed: () => launchUrl(
                  Uri.parse(kLichessPuzzlesUrl),
                  mode: LaunchMode.externalApplication,
                ),
                icon: const Icon(Icons.dataset_outlined, size: 17),
                label: const Text('Lichess Open DB (CC0)'),
              ),
            ],
          ),
        ],
      ),
    ),
  );
}

// =========================================================================
// Shared Sheet Helpers
// =========================================================================
class _SheetHeader extends StatelessWidget {
  const _SheetHeader({
    required this.icon,
    required this.title,
    required this.onClose,
    this.iconColor,
  });

  final IconData icon;
  final String title;
  final VoidCallback onClose;
  final Color? iconColor;

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.fromLTRB(18, 12, 8, 10),
      decoration: BoxDecoration(
        border: Border(bottom: BorderSide(color: cs.outlineVariant)),
      ),
      child: Row(
        children: [
          Icon(icon, size: 20, color: iconColor ?? cs.primary),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              title,
              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
            ),
          ),
          IconButton(onPressed: onClose, icon: const Icon(Icons.close_rounded)),
        ],
      ),
    );
  }
}

class _KpiTile extends StatelessWidget {
  const _KpiTile({
    required this.label,
    required this.value,
    required this.color,
  });

  final String label;
  final String value;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text(label, style: TextStyle(fontSize: 11, color: cs.onSurfaceVariant, fontWeight: FontWeight.w600)),
            const SizedBox(height: 2),
            Text(
              value,
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w800,
                color: color,
                fontFeatures: const [FontFeature.tabularFigures()],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _SparklinePainter extends CustomPainter {
  _SparklinePainter({required this.values, required this.color});

  final List<int> values;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    if (values.isEmpty) return;
    final minV = (values.reduce(math.min) - 25).toDouble();
    final maxV = (values.reduce(math.max) + 25).toDouble();
    final span = math.max(50.0, maxV - minV);

    final pts = <Offset>[];
    for (var i = 0; i < values.length; i++) {
      final x = values.length == 1
          ? size.width / 2
          : (i / (values.length - 1)) * size.width;
      final y = size.height - ((values[i] - minV) / span) * (size.height - 12) - 6;
      pts.add(Offset(x, y));
    }

    if (pts.length > 1) {
      final path = Path()..moveTo(pts.first.dx, pts.first.dy);
      for (var i = 1; i < pts.length; i++) {
        path.lineTo(pts[i].dx, pts[i].dy);
      }
      final fill = Path.from(path)
        ..lineTo(pts.last.dx, size.height)
        ..lineTo(pts.first.dx, size.height)
        ..close();

      canvas.drawPath(fill, Paint()..color = color.withValues(alpha: 0.14));
      canvas.drawPath(
        path,
        Paint()
          ..color = color
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2.4
          ..strokeCap = StrokeCap.round
          ..strokeJoin = StrokeJoin.round,
      );
    } else {
      canvas.drawLine(
        Offset(0, size.height / 2),
        Offset(size.width, size.height / 2),
        Paint()
          ..color = color.withValues(alpha: 0.35)
          ..strokeWidth = 1.5,
      );
    }
    canvas.drawCircle(pts.last, 4.5, Paint()..color = color);
  }

  @override
  bool shouldRepaint(covariant _SparklinePainter old) =>
      old.values != values || old.color != color;
}
