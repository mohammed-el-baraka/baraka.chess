import 'dart:math' as math;
import 'package:dartchess/dartchess.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';
import '../data/theme_catalog.dart';
import '../l10n/app_strings.dart';
import '../models/puzzle.dart';
import '../services/progress_storage.dart';
import '../state/puzzle_controller.dart';
import '../theme/app_theme.dart';
import '../widgets/barkok_mascot.dart';

const String kBarkokWebUrl = 'https://mohammed-el-baraka.github.io/barkok-chess/';
const String kBarkokPrivacyUrl =
    'https://mohammed-el-baraka.github.io/barkok-chess/privacy-policy.html';
const String kLichessPuzzlesUrl = 'https://database.lichess.org/#puzzles';

// =========================================================================
// 1. Theme & Rating Filter Sheet (Localized EN / FR / AR)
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
    final s = widget.controller.strings;
    final manifest = widget.controller.manifest;
    final minBound = manifest != null
        ? ((manifest.ratingMin ~/ 50) * 50).toDouble().clamp(400.0, 2000.0)
        : 600.0;
    final maxBound = manifest != null
        ? (((manifest.ratingMax + 49) ~/ 50) * 50)
            .toDouble()
            .clamp(1200.0, 3200.0)
        : 2650.0;

    final start = _minRating.clamp(minBound, maxBound - 50);
    final end = _maxRating.clamp(start + 50, maxBound);

    final availableThemes =
        manifest?.themes.keys.toSet() ?? kThemeCatalog.map((t) => t.id).toSet();

    return DraggableScrollableSheet(
      initialChildSize: 0.85,
      maxChildSize: 0.94,
      minChildSize: 0.5,
      expand: false,
      builder: (context, scrollController) => Column(
        children: [
          _SheetHeader(
            icon: Icons.filter_list_rounded,
            title: s.themesArenaTitle,
            onClose: () => Navigator.pop(context),
          ),
          Expanded(
            child: ListView(
              controller: scrollController,
              padding: const EdgeInsets.all(16),
              children: [
                Text(
                  'ELO: ${start.round()} – ${end.round()}',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 0.5,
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
                  title: Text(
                    s.isAr
                        ? 'الألغاز غير المحلولة فقط'
                        : (s.isFr
                            ? 'Problèmes non vus uniquement'
                            : 'Unseen puzzles only'),
                    style: const TextStyle(
                        fontSize: 13.5, fontWeight: FontWeight.w600),
                  ),
                  value: _unseenOnly,
                  onChanged: (v) => setState(() => _unseenOnly = v),
                ),
                const SizedBox(height: 8),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      '${s.themesLabel.toUpperCase()}${_themes.isNotEmpty ? ' (${_themes.length})' : ''}',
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
                        child: Text(
                          s.isAr ? 'مسح الكل' : (s.isFr ? 'Effacer' : 'Clear all'),
                          style: const TextStyle(fontSize: 12),
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 6),
                for (final category in kThemeCategories) ...[
                  () {
                    final items = kThemeCatalog
                        .where((t) =>
                            t.category == category &&
                            availableThemes.contains(t.id))
                        .toList();
                    if (items.isEmpty) return const SizedBox.shrink();
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            s.categoryLabel(category),
                            style: const TextStyle(
                                fontSize: 12.5, fontWeight: FontWeight.w700),
                          ),
                          const SizedBox(height: 8),
                          Wrap(
                            spacing: 6,
                            runSpacing: 6,
                            children: items.map((item) {
                              final selected = _themes.contains(item.id);
                              final count = manifest?.themes[item.id];
                              final label = s.motif(item.id).label;
                              return FilterChip(
                                selected: selected,
                                label: Text(
                                  count != null ? '$label ($count)' : label,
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
                child: Text(
                  s.isAr
                      ? 'ابدأ التدريب'
                      : (s.isFr ? 'Commencer' : 'Start Practicing'),
                  style: const TextStyle(fontWeight: FontWeight.w700),
                ),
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
        final s = controller.strings;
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
                title: s.mistakesArenaTitle,
                onClose: () => Navigator.pop(context),
              ),
              Expanded(
                child: ListView(
                  controller: scrollController,
                  padding: const EdgeInsets.all(16),
                  children: [
                    if (weakest.isNotEmpty) ...[
                      ...weakest.map(
                        (item) => Card(
                          margin: const EdgeInsets.only(bottom: 8),
                          child: ListTile(
                            title: Text(
                              s.motif(item.theme).label,
                              style: const TextStyle(
                                  fontSize: 13.5, fontWeight: FontWeight.w700),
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
                                  '${item.accuracy}% (${item.solved}/${item.solved + item.failed})',
                                  style: TextStyle(
                                      fontSize: 11.5,
                                      color: cs.onSurfaceVariant),
                                ),
                              ],
                            ),
                            trailing: FilledButton.tonal(
                              onPressed: () {
                                controller.practiceTheme(item.theme);
                                Navigator.pop(context);
                              },
                              child: Text(s.isAr ? 'تدرّب' : 'Train'),
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 14),
                    ],
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          '${s.mistakesArenaTitle.toUpperCase()} (${progress.mistakeQueue.length})',
                          style: TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w800,
                            color: cs.onSurfaceVariant,
                          ),
                        ),
                        if (progress.mistakeQueue.isNotEmpty)
                          TextButton(
                            onPressed: controller.clearMistakeQueue,
                            child: Text(
                              s.isAr ? 'مسح' : (s.isFr ? 'Vider' : 'Clear'),
                              style: const TextStyle(color: BarakaColors.error),
                            ),
                          ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    if (progress.mistakeQueue.isEmpty)
                      Card(
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: Text(
                            s.mistakesArenaDefault,
                            style: TextStyle(
                                fontSize: 12.5, color: cs.onSurfaceVariant),
                          ),
                        ),
                      )
                    else
                      ...progress.mistakeQueue.map(
                        (item) => Card(
                          margin: const EdgeInsets.only(bottom: 8),
                          child: ListTile(
                            title: Text(
                              '#${item.puzzleId} · Elo ${item.rating}',
                              style: const TextStyle(
                                  fontSize: 13.5, fontWeight: FontWeight.w700),
                            ),
                            subtitle: Text(
                              item.themes
                                  .take(3)
                                  .map((t) => s.motif(t).label)
                                  .join(' · '),
                              style: TextStyle(
                                  fontSize: 11.5, color: cs.onSurfaceVariant),
                            ),
                            trailing: FilledButton(
                              onPressed: () {
                                controller.practiceSpecificMistake(
                                  item.puzzleId,
                                  item.rating,
                                );
                                Navigator.pop(context);
                              },
                              child: Text(s.retryBtn),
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
                  'Copied to your clipboard! Compatible with Barkok Chess web & Android.',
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
                'Paste a Barkok Chess JSON backup below:',
                style: TextStyle(fontSize: 12.5),
              ),
              const SizedBox(height: 8),
              TextField(
                controller: textCtrl,
                maxLines: 6,
                style: const TextStyle(fontFamily: 'monospace', fontSize: 11.5),
                decoration: InputDecoration(
                  hintText: '{"app":"barkok.chess","progress":{...}}',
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
        final s = widget.controller.strings;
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
                title: s.statsBtn,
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
                        _KpiTile(
                            label: 'Elo',
                            value: '${p.rating}',
                            color: cs.primary),
                        _KpiTile(
                            label: 'Accuracy',
                            value: '$acc%',
                            color: BarakaColors.success),
                        _KpiTile(
                            label: 'Best Streak',
                            value: '${p.bestStreak}',
                            color: BarakaColors.goldFor(context)),
                        _KpiTile(
                            label: 'Solved',
                            value: '${p.totalSolved}',
                            color: cs.primary),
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
                              'Elo History (${p.ratingHistory.length})',
                              style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w700,
                                  color: cs.onSurfaceVariant),
                            ),
                            const SizedBox(height: 10),
                            SizedBox(
                              height: 76,
                              width: double.infinity,
                              child: CustomPaint(
                                painter: _SparklinePainter(
                                  values: p.ratingHistory.isEmpty
                                      ? [p.rating]
                                      : p.ratingHistory
                                          .map((e) => e.rating)
                                          .toList(),
                                  color: cs.primary,
                                ),
                              ),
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
                            onPressed: () =>
                                setState(() => _confirmReset = true),
                            child: const Text('Reset',
                                style: TextStyle(color: BarakaColors.error)),
                          )
                        else
                          FilledButton(
                            style: FilledButton.styleFrom(
                                backgroundColor: BarakaColors.error),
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
                      ...themeEntries.map(
                        (e) => Padding(
                          padding: const EdgeInsets.only(bottom: 8),
                          child: Row(
                            children: [
                              SizedBox(
                                width: 125,
                                child: Text(
                                  s.motif(e.key).label,
                                  style: const TextStyle(
                                      fontSize: 12.5,
                                      fontWeight: FontWeight.w600),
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
                                style: TextStyle(
                                    fontSize: 11.5, color: cs.onSurfaceVariant),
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
// 4. Settings Sheet — FIXED Visual 4x4 Board Chooser + LIVE Piece Graphics,
//    EN / FR / AR Language Picker, Daily 3-Puzzle Notifications, Ad-Free Shield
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
  bool _loadingRewardedAd = false;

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
        final str = widget.controller.strings;
        final s = widget.controller.progress.settings;
        final mf = widget.controller.manifest;
        final activePalette = paletteForId(s.boardTheme);
        final gold = BarakaColors.goldFor(context);

        return DraggableScrollableSheet(
          initialChildSize: 0.90,
          maxChildSize: 0.96,
          minChildSize: 0.55,
          expand: false,
          builder: (context, scrollController) => Column(
            children: [
              _SheetHeader(
                icon: Icons.palette_rounded,
                title: str.settingsSheetTitle,
                onClose: () => Navigator.pop(context),
              ),
              Expanded(
                child: ListView(
                  controller: scrollController,
                  padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
                  children: [
                    // 1. Language Switcher (English · Français · العربية)
                    Text(
                      str.languageHeading,
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.6,
                        color: cs.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: 8),
                    SizedBox(
                      width: double.infinity,
                      child: SegmentedButton<AppLanguage>(
                        showSelectedIcon: false,
                        segments: AppLanguage.values
                            .map(
                              (lang) => ButtonSegment<AppLanguage>(
                                value: lang,
                                label: Text(
                                  lang.displayName,
                                  style: const TextStyle(
                                      fontSize: 12.5,
                                      fontWeight: FontWeight.w700),
                                ),
                              ),
                            )
                            .toList(),
                        selected: {widget.controller.language},
                        onSelectionChanged: (sel) =>
                            widget.controller.setLanguage(sel.first),
                      ),
                    ),
                    const SizedBox(height: 16),

                    // 2. Dark / Light Appearance
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          str.themeModeLabel,
                          style: const TextStyle(
                              fontWeight: FontWeight.w700, fontSize: 13.5),
                        ),
                        SegmentedButton<AppThemePreference>(
                          showSelectedIcon: false,
                          segments: [
                            ButtonSegment(
                              value: AppThemePreference.dark,
                              icon: const Icon(Icons.dark_mode_rounded, size: 16),
                              label: Text(str.darkLabel),
                            ),
                            ButtonSegment(
                              value: AppThemePreference.light,
                              icon:
                                  const Icon(Icons.light_mode_rounded, size: 16),
                              label: Text(str.lightLabel),
                            ),
                          ],
                          selected: {s.themeMode},
                          onSelectionChanged: (sel) =>
                              widget.controller.updateSettings(
                            s.copyWith(themeMode: sel.first),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 20),

                    // 3. FIXED Visual 4x4 Chessboard Palette Chooser (zero clipping!)
                    Text(
                      str.boardPaletteHeading,
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.6,
                        color: cs.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: 10),
                    LayoutBuilder(
                      builder: (context, constraints) {
                        final tileWidth = (constraints.maxWidth - 16) / 3;
                        return Wrap(
                          spacing: 8,
                          runSpacing: 8,
                          children: kBoardPalettes.map((p) {
                            final active = s.boardTheme == p.id;
                            return SizedBox(
                              width: tileWidth,
                              child: Material(
                                color: active
                                    ? cs.primaryContainer
                                    : cs.surfaceContainerHigh,
                                borderRadius: BorderRadius.circular(14),
                                child: InkWell(
                                  borderRadius: BorderRadius.circular(14),
                                  onTap: () => widget.controller.updateSettings(
                                    s.copyWith(boardTheme: p.id),
                                  ),
                                  child: Container(
                                    padding: const EdgeInsets.symmetric(
                                        vertical: 10, horizontal: 6),
                                    decoration: BoxDecoration(
                                      borderRadius: BorderRadius.circular(14),
                                      border: Border.all(
                                        color: active
                                            ? cs.primary
                                            : cs.outlineVariant,
                                        width: active ? 2.2 : 1,
                                      ),
                                    ),
                                    child: Column(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        _Mini4x4BoardSwatch(
                                          light: p.light,
                                          dark: p.dark,
                                          active: active,
                                        ),
                                        const SizedBox(height: 7),
                                        Text(
                                          str.boardPaletteName(p.id.name),
                                          style: TextStyle(
                                            fontSize: 12,
                                            fontWeight: active
                                                ? FontWeight.w800
                                                : FontWeight.w600,
                                            color: cs.onSurface,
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
                          }).toList(),
                        );
                      },
                    ),
                    const SizedBox(height: 22),

                    // 4. FIXED Visual Chess Piece Style Chooser — Renders ACTUAL Chess Pieces!
                    Text(
                      str.pieceStyleHeading,
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.6,
                        color: cs.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: 10),
                    LayoutBuilder(
                      builder: (context, constraints) {
                        final cardWidth = (constraints.maxWidth - 10) / 2;
                        return Wrap(
                          spacing: 10,
                          runSpacing: 10,
                          children: PieceThemeId.values.map((pieceId) {
                            final active = s.pieceTheme == pieceId;
                            final assets = pieceAssetsForId(pieceId);
                            return SizedBox(
                              width: cardWidth,
                              child: Material(
                                color: active
                                    ? cs.primaryContainer
                                    : cs.surfaceContainerHigh,
                                borderRadius: BorderRadius.circular(16),
                                child: InkWell(
                                  borderRadius: BorderRadius.circular(16),
                                  onTap: () => widget.controller.updateSettings(
                                    s.copyWith(pieceTheme: pieceId),
                                  ),
                                  child: Container(
                                    padding: const EdgeInsets.all(10),
                                    decoration: BoxDecoration(
                                      borderRadius: BorderRadius.circular(16),
                                      border: Border.all(
                                        color: active
                                            ? cs.primary
                                            : cs.outlineVariant,
                                        width: active ? 2.2 : 1,
                                      ),
                                    ),
                                    child: Column(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        // 3 Real Chess Pieces (White King, White Knight, Black Queen)
                                        // rendered directly on the active board palette squares!
                                        ClipRRect(
                                          borderRadius:
                                              BorderRadius.circular(9),
                                          child: Container(
                                            height: 46,
                                            decoration: BoxDecoration(
                                              border: Border.all(
                                                color: Colors.black
                                                    .withValues(alpha: 0.15),
                                              ),
                                            ),
                                            child: Row(
                                              children: [
                                                Expanded(
                                                  child: ColoredBox(
                                                    color: activePalette.dark,
                                                    child: Padding(
                                                      padding:
                                                          const EdgeInsets.all(
                                                              4),
                                                      child: Image(
                                                        image: assets[PieceKind
                                                            .whiteKing]!,
                                                        fit: BoxFit.contain,
                                                      ),
                                                    ),
                                                  ),
                                                ),
                                                Expanded(
                                                  child: ColoredBox(
                                                    color: activePalette.light,
                                                    child: Padding(
                                                      padding:
                                                          const EdgeInsets.all(
                                                              4),
                                                      child: Image(
                                                        image: assets[PieceKind
                                                            .whiteKnight]!,
                                                        fit: BoxFit.contain,
                                                      ),
                                                    ),
                                                  ),
                                                ),
                                                Expanded(
                                                  child: ColoredBox(
                                                    color: activePalette.dark,
                                                    child: Padding(
                                                      padding:
                                                          const EdgeInsets.all(
                                                              4),
                                                      child: Image(
                                                        image: assets[PieceKind
                                                            .blackQueen]!,
                                                        fit: BoxFit.contain,
                                                      ),
                                                    ),
                                                  ),
                                                ),
                                              ],
                                            ),
                                          ),
                                        ),
                                        const SizedBox(height: 7),
                                        Row(
                                          mainAxisAlignment:
                                              MainAxisAlignment.center,
                                          children: [
                                            if (active) ...[
                                              Icon(Icons.check_circle_rounded,
                                                  size: 14, color: cs.primary),
                                              const SizedBox(width: 4),
                                            ],
                                            Flexible(
                                              child: Text(
                                                str.pieceSetName(pieceId.name),
                                                style: TextStyle(
                                                  fontSize: 12,
                                                  fontWeight: active
                                                      ? FontWeight.w800
                                                      : FontWeight.w600,
                                                  color: cs.onSurface,
                                                ),
                                                maxLines: 1,
                                                overflow: TextOverflow.ellipsis,
                                              ),
                                            ),
                                          ],
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
                              ),
                            );
                          }).toList(),
                        );
                      },
                    ),
                    const SizedBox(height: 20),

                    // 5. Duolingo-Style Coach Barkok Daily 3-Puzzle Notifications
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: cs.primaryContainer.withValues(alpha: 0.45),
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(
                          color: cs.primary.withValues(alpha: 0.3),
                        ),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          SwitchListTile(
                            contentPadding: EdgeInsets.zero,
                            secondary: const BarkokMascot(
                              mood: BarkokMood.happy,
                              size: 36,
                            ),
                            title: Text(
                              str.dailyNotificationsTitle,
                              style: const TextStyle(
                                  fontSize: 13, fontWeight: FontWeight.w800),
                            ),
                            subtitle: Text(
                              str.dailyNotificationsSubtitle,
                              style: const TextStyle(fontSize: 11.5),
                            ),
                            value: s.notificationsEnabled,
                            onChanged: (v) => widget.controller.updateSettings(
                              s.copyWith(notificationsEnabled: v),
                            ),
                          ),
                          if (s.notificationsEnabled)
                            Align(
                              alignment: AlignmentDirectional.centerEnd,
                              child: OutlinedButton.icon(
                                onPressed: () {
                                  widget.controller.triggerTestNotification();
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    SnackBar(
                                      content: Text(str.testNotificationBtn),
                                      duration: const Duration(seconds: 2),
                                    ),
                                  );
                                },
                                icon: const Icon(
                                    Icons.notifications_active_outlined,
                                    size: 16),
                                label: Text(
                                  str.testNotificationBtn,
                                  style: const TextStyle(fontSize: 11.5),
                                ),
                              ),
                            ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 12),

                    // 6. Voluntary 24h Ad-Free Shield (High-Retention Rewarded Ad Option!)
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: cs.surfaceContainerHigh,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: gold.withValues(alpha: 0.35)),
                      ),
                      child: Row(
                        children: [
                          Icon(Icons.shield_rounded, color: gold, size: 24),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  s.isAdFreeActive
                                      ? (str.isAr
                                          ? 'درع بدون إعلانات مفعّل (24 ساعة)!'
                                          : (str.isFr
                                              ? 'Bouclier Sans Pub actif (24h) !'
                                              : '24h Ad-Free Shield Active!'))
                                      : (str.isAr
                                          ? 'تدرّب 24 ساعة بدون أي إعلانات'
                                          : (str.isFr
                                              ? '24h sans aucune publicité'
                                              : 'Unlock 24h Ad-Free Training')),
                                  style: const TextStyle(
                                      fontSize: 12.5,
                                      fontWeight: FontWeight.w800),
                                ),
                                Text(
                                  str.isAr
                                      ? 'الإعلانات تظهر فقط بعد 3 أخطاء في ألغاز مختلفة — أو شاهد إعلاناً واحداً لإلغائها 24 ساعة.'
                                      : (str.isFr
                                          ? 'Pub uniquement après 3 erreurs distinctes — ou regardez 1 vidéo pour 24h sans pub.'
                                          : 'Ads only appear after 3 missed puzzles — or watch 1 short clip for 24h ad-free.'),
                                  style: TextStyle(
                                      fontSize: 11, color: cs.onSurfaceVariant),
                                ),
                              ],
                            ),
                          ),
                          if (!s.isAdFreeActive)
                            FilledButton.tonalIcon(
                              onPressed: _loadingRewardedAd
                                  ? null
                                  : () async {
                                      setState(() => _loadingRewardedAd = true);
                                      final ok = await widget.controller
                                          .unlock24hAdFreeViaRewardedVideo();
                                      if (!mounted) return;
                                      setState(
                                          () => _loadingRewardedAd = false);
                                      if (!context.mounted) return;
                                      ScaffoldMessenger.of(context)
                                          .showSnackBar(
                                        SnackBar(
                                          content: Text(
                                            ok
                                                ? (str.isAr
                                                    ? 'تم تفعيل درع 24 ساعة بدون إعلانات!'
                                                    : (str.isFr
                                                        ? 'Bouclier 24h sans publicité débloqué !'
                                                        : '24-hour Ad-Free Shield unlocked!'))
                                                : (str.isAr
                                                    ? 'الإعلان غير متاح حالياً — استمتع بالتدريب بدون إنترنت!'
                                                    : (str.isFr
                                                        ? 'Vidéo non disponible pour le moment — bon entraînement !'
                                                        : 'Video ad unavailable right now — enjoy uninterrupted training!')),
                                          ),
                                        ),
                                      );
                                    },
                              icon: _loadingRewardedAd
                                  ? const SizedBox(
                                      width: 14,
                                      height: 14,
                                      child: CircularProgressIndicator(
                                        strokeWidth: 2,
                                      ),
                                    )
                                  : const Icon(
                                      Icons.play_circle_outline_rounded,
                                      size: 16,
                                    ),
                              label: Text(
                                str.isAr
                                    ? 'شاهد إعلاناً'
                                    : (str.isFr ? 'Voir pub' : 'Watch Ad'),
                                style: const TextStyle(
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w800),
                              ),
                            ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 12),

                    // 7. Gameplay & Audio/Haptics Toggles
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: Text(
                        str.isAr
                            ? 'المؤثرات الصوتية'
                            : (str.isFr ? 'Effets sonores' : 'Sound effects'),
                        style: const TextStyle(
                            fontSize: 13.5, fontWeight: FontWeight.w600),
                      ),
                      value: s.soundEnabled,
                      onChanged: (v) => widget.controller
                          .updateSettings(s.copyWith(soundEnabled: v)),
                    ),
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: Text(
                        str.isAr
                            ? 'اهتزاز اللمس (Haptics)'
                            : (str.isFr
                                ? 'Retour haptique'
                                : 'Haptic feedback'),
                        style: const TextStyle(
                            fontSize: 13.5, fontWeight: FontWeight.w600),
                      ),
                      value: s.hapticsEnabled,
                      onChanged: (v) => widget.controller
                          .updateSettings(s.copyWith(hapticsEnabled: v)),
                    ),
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: Text(
                        str.isAr
                            ? 'الانتقال التلقائي للغز التالي'
                            : (str.isFr
                                ? 'Passage automatique au suivant'
                                : 'Auto-advance on solve'),
                        style: const TextStyle(
                            fontSize: 13.5, fontWeight: FontWeight.w600),
                      ),
                      value: s.autoAdvance,
                      onChanged: (v) => widget.controller
                          .updateSettings(s.copyWith(autoAdvance: v)),
                    ),
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: Text(
                        str.isAr
                            ? 'إظهار هدف اللغز التكتيكي'
                            : (str.isFr
                                ? 'Afficher l’objectif tactique'
                                : 'Show puzzle objective'),
                        style: const TextStyle(
                            fontSize: 13.5, fontWeight: FontWeight.w600),
                      ),
                      value: s.showObjectiveHint,
                      onChanged: (v) => widget.controller
                          .updateSettings(s.copyWith(showObjectiveHint: v)),
                    ),
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: Text(
                        str.isAr
                            ? 'إظهار إحداثيات الرقعة'
                            : (str.isFr
                                ? 'Coordonnées de l’échiquier'
                                : 'Show board coordinates'),
                        style: const TextStyle(
                            fontSize: 13.5, fontWeight: FontWeight.w600),
                      ),
                      value: s.showCoordinates,
                      onChanged: (v) => widget.controller
                          .updateSettings(s.copyWith(showCoordinates: v)),
                    ),
                    const Divider(height: 26),

                    // Dataset Info & Optional External Shard URL
                    if (mf != null)
                      Text(
                        '${mf.totalPuzzles} Stockfish-verified puzzles · ${mf.shards.length} shards (${widget.controller.loadedShardIds.length} active in RAM)',
                        style:
                            TextStyle(fontSize: 12, color: cs.onSurfaceVariant),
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
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        FilledButton(
                          onPressed: () {
                            widget.controller.updateSettings(
                              s.copyWith(
                                  customPuzzleBaseUrl: _urlCtrl.text.trim()),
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

/// Crisp 4x4 mini chessboard preview widget with high-contrast border
class _Mini4x4BoardSwatch extends StatelessWidget {
  const _Mini4x4BoardSwatch({
    required this.light,
    required this.dark,
    required this.active,
  });

  final Color light;
  final Color dark;
  final bool active;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 46,
      height: 46,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(8),
        border: Border.all(
          color: Colors.black.withValues(alpha: 0.22),
          width: 1,
        ),
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(7),
        child: Column(
          children: List.generate(
            4,
            (r) => Expanded(
              child: Row(
                children: List.generate(4, (c) {
                  final isLight = (r + c) % 2 == 0;
                  final isHighlight = active && (r == 1 && c == 2);
                  return Expanded(
                    child: ColoredBox(
                      color: isHighlight
                          ? const Color(0xFFDBBC7B)
                          : (isLight ? light : dark),
                    ),
                  );
                }),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

// =========================================================================
// 5. About Sheet (Barkok Chess + Privacy Policy + Lichess CC0 Credit)
// =========================================================================
void showAboutBarakaSheet(BuildContext context, [PuzzleController? controller]) {
  final cs = Theme.of(context).colorScheme;
  final appTitle = controller?.strings.appFullName ?? 'Barkok Chess';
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
              const BarkokMascot(mood: BarkokMood.happy, size: 48),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      appTitle,
                      style: Theme.of(context)
                          .textTheme
                          .titleLarge
                          ?.copyWith(fontWeight: FontWeight.w800),
                    ),
                    Text(
                      'Puzzles & Tactical Coach · v2.0.0',
                      style:
                          TextStyle(fontSize: 12, color: cs.onSurfaceVariant),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Text(
            '12,201 Stockfish-19-verified real-game chess tactics with step-by-step Coach Barkok explanations in English, French, and Arabic.',
            style: TextStyle(
                fontSize: 13, color: cs.onSurfaceVariant, height: 1.45),
          ),
          const SizedBox(height: 12),
          Card(
            margin: EdgeInsets.zero,
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Text(
                'Puzzles curated from the Lichess Open Puzzle Database (Creative Commons CC0 Public Domain).',
                style: TextStyle(fontSize: 12, color: cs.onSurfaceVariant),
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
                  Uri.parse(kBarkokWebUrl),
                  mode: LaunchMode.externalApplication,
                ),
                icon: const Icon(Icons.public_rounded, size: 17),
                label: const Text('Web App'),
              ),
              OutlinedButton.icon(
                onPressed: () => launchUrl(
                  Uri.parse(kBarkokPrivacyUrl),
                  mode: LaunchMode.externalApplication,
                ),
                icon: const Icon(Icons.privacy_tip_outlined, size: 17),
                label: const Text('Privacy Policy'),
              ),
              OutlinedButton.icon(
                onPressed: () => launchUrl(
                  Uri.parse(kLichessPuzzlesUrl),
                  mode: LaunchMode.externalApplication,
                ),
                icon: const Icon(Icons.dataset_outlined, size: 17),
                label: const Text('Lichess CC0'),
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
            Text(label,
                style: TextStyle(
                    fontSize: 11,
                    color: cs.onSurfaceVariant,
                    fontWeight: FontWeight.w600)),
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
      final y =
          size.height - ((values[i] - minV) / span) * (size.height - 12) - 6;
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
