import 'dart:ui' show PlatformDispatcher;
import 'package:flutter/widgets.dart';

enum AppLanguage { en, fr, ar }

extension AppLanguageX on AppLanguage {
  String get code => name;

  bool get isRtl => this == AppLanguage.ar;

  TextDirection get textDirection =>
      isRtl ? TextDirection.rtl : TextDirection.ltr;

  Locale get locale => Locale(code);

  String get displayName {
    switch (this) {
      case AppLanguage.en:
        return 'English';
      case AppLanguage.fr:
        return 'Français';
      case AppLanguage.ar:
        return 'العربية';
    }
  }

  String get shortBadge {
    switch (this) {
      case AppLanguage.en:
        return 'EN';
      case AppLanguage.fr:
        return 'FR';
      case AppLanguage.ar:
        return 'ع';
    }
  }

  static AppLanguage detectSystemDefault() {
    final code =
        PlatformDispatcher.instance.locale.languageCode.toLowerCase();
    if (code == 'ar') return AppLanguage.ar;
    if (code == 'fr') return AppLanguage.fr;
    return AppLanguage.en;
  }

  static AppLanguage fromCode(String? raw) {
    if (raw == null || raw.isEmpty) return detectSystemDefault();
    for (final lang in AppLanguage.values) {
      if (lang.name == raw) return lang;
    }
    return detectSystemDefault();
  }
}

class MotifLesson {
  const MotifLesson({
    required this.label,
    required this.clue,
    required this.takeaway,
  });

  final String label;
  final String clue;
  final String takeaway;
}

class AppStrings {
  const AppStrings(this.lang);

  final AppLanguage lang;

  bool get isAr => lang == AppLanguage.ar;
  bool get isFr => lang == AppLanguage.fr;

  String get appBrandFirst => isAr ? 'شطرنج ' : 'Barkok';
  String get appBrandAccent => isAr ? 'برقوق' : (isFr ? ' Échecs' : ' Chess');
  String get appFullName =>
      isAr ? 'شطرنج برقوق' : (isFr ? 'Barkok Échecs' : 'Barkok Chess');
  String get coachName =>
      isAr ? 'المدرب برقوق' : 'Coach Barkok';

  // Navigation & Modes
  String get ratedLabel =>
      isAr ? 'مصنّف' : (isFr ? 'Classé' : 'Rated');
  String get themesLabel =>
      isAr ? 'الأنماط' : (isFr ? 'Thèmes' : 'Themes');
  String mistakesNavLabel(int n) {
    if (isAr) return n > 0 ? 'أخطاء ($n)' : 'الأخطاء';
    if (isFr) return n > 0 ? 'Erreurs ($n)' : 'Erreurs';
    return n > 0 ? 'Mistakes ($n)' : 'Mistakes';
  }

  // Lobby
  String get playRatedCta =>
      isAr ? 'العب الألغاز المصنّفة' : (isFr ? 'Jouer en Classé' : 'Play Rated Puzzles');
  String get startRatedCta =>
      isAr ? 'ابدأ التدريب المصنّف' : (isFr ? 'Démarrer l’Entraînement' : 'Start Rated Training');
  String nextRankAt(int elo) => isAr
      ? 'الرتبة القادمة عند $elo نقطة'
      : (isFr ? 'Prochain rang à $elo Elo' : 'Next rank at $elo Elo');
  String streakBest(int best) => isAr
      ? 'سلسلة · الأفضل $best'
      : (isFr ? 'Série · Record $best' : 'Streak · Best $best');
  String solvedCount(int n) => isAr
      ? '$n محلول'
      : (isFr ? '$n Résolus' : '$n Solved');
  String get todayLabel =>
      isAr ? 'هدف اليوم' : (isFr ? 'Aujourd’hui' : 'Today');
  String get trainingModesHeading =>
      isAr ? 'أوضاع التدريب' : (isFr ? 'MODES D’ENTRAÎNEMENT' : 'TRAINING MODES');
  String verifiedPuzzlesCount(String formatted) => isAr
      ? '$formatted لغز موثّق'
      : (isFr ? '$formatted problèmes vérifiés' : '$formatted verified puzzles');

  String get ratedArenaTitle =>
      isAr ? 'التدريب المصنّف الذكي' : (isFr ? 'Classé Adaptatif' : 'Rated Adaptive');
  String ratedArenaSubtitle(int rating) => isAr
      ? 'ألغاز بمستوى $rating تتكيّف معك مع شرح المدرب برقوق لكل فكرة.'
      : (isFr
          ? 'Problèmes autour de $rating Elo avec les explications de Coach Barkok.'
          : 'Elo-matched puzzles around $rating with Coach Barkok lessons on every tactic.');

  String get themesArenaTitle =>
      isAr ? 'مختبر الأنماط والتصنيف' : (isFr ? 'Labo Thèmes & Elo' : 'Themes & Rating Lab');
  String get themesArenaSubtitle => isAr
      ? 'تدرّب على الشوكة، الربط، التضحيات أو الترقية الفرعية حسب مستواك.'
      : (isFr
          ? 'Travaillez fourchettes, clouages, sacrifices et mats par niveau.'
          : 'Train specific tactical motifs and custom rating bands with Barkok.');
  String get motifsBadge =>
      isAr ? '25 نمطاً' : (isFr ? '25 Thèmes' : '25 Motifs');

  String get mistakesArenaTitle =>
      isAr ? 'مراجعة الأخطاء' : (isFr ? 'Révision des Erreurs' : 'Mistake Review');
  String get mistakesArenaDefault => isAr
      ? 'أعد حل الألغاز الفائتة مع شرح برقوق حتى يترسخ النمط في ذهنك.'
      : (isFr
          ? 'Rejouez vos erreurs avec Barkok jusqu’à maîtriser chaque motif.'
          : 'Retry missed puzzles with Barkok’s coaching until every pattern clicks.');
  String mistakesFocus(String theme, int acc) => isAr
      ? 'فرصة تطور سريعة: $theme (دقة $acc%).'
      : (isFr
          ? 'Priorité conseillée : $theme ($acc% de précision).'
          : 'Focus opportunity: $theme ($acc% accuracy).');
  String queuedBadge(int n) => n > 0
      ? (isAr ? '$n للمراجعة' : (isFr ? '$n à revoir' : '$n queued'))
      : (isAr ? 'مكتمل' : (isFr ? 'Tout clair' : 'All clear'));

  String get quickDrillsHeading =>
      isAr ? 'تدريبات سريعة' : (isFr ? 'EXERCICES RAPIDES' : 'QUICK-LAUNCH DRILLS');
  String get all25Link =>
      isAr ? 'كل 25 ←' : (isFr ? 'Les 25 →' : 'All 25 →');
  String get customizeBtn =>
      isAr ? 'تخصيص' : (isFr ? 'Personnaliser' : 'Customize');
  String boardOfflineFooter(String boardName) => isAr
      ? 'رقعة $boardName · يعمل بدون إنترنت'
      : (isFr ? 'Échiquier $boardName · Hors-ligne' : '$boardName Board · Offline Ready');

  // Trainer & Solving Flow
  String get loadingPuzzles => isAr
      ? 'برقوق يجهّز الألغاز…'
      : (isFr ? 'Barkok charge les problèmes…' : 'Barkok is loading puzzles…');
  String get settingUpTitle => isAr
      ? 'برقوق يرتب الرقعة…'
      : (isFr ? 'Barkok prépare la position…' : 'Barkok is setting up…');
  String get watchSetupDetail => isAr
      ? 'راقب نقلة الخصم الأخيرة واكتشف الثغرة'
      : (isFr ? 'Observez bien le dernier coup adverse' : 'Watch the opponent’s last move closely');
  String yourTurnSide(bool white) => white
      ? (isAr ? 'دورك — النقلة للأبيض' : (isFr ? 'À vous — Trait aux Blancs' : 'Your turn — White to move'))
      : (isAr ? 'دورك — النقلة للأسود' : (isFr ? 'À vous — Trait aux Noirs' : 'Your turn — Black to move'));
  String opponentPlayed(String san) => isAr
      ? 'لعب الخصم $san'
      : (isFr ? 'L’adversaire a joué $san' : 'Opponent played $san');
  String opponentReplied(String san) => isAr
      ? 'ردّ الخصم بـ $san — أكمل الضربة!'
      : (isFr ? 'Réponse : $san — concluez !' : 'Opponent replied $san — finish it!');
  String goodMove(String san) => isAr
      ? 'نقلة ممتازة ($san)!'
      : (isFr ? 'Excellent coup ($san) !' : 'Great move ($san)!');
  String get keepGoingDetail => isAr
      ? 'واصل الحساب — اعثر على النقلة المكملة'
      : (isFr ? 'Continuez — trouvez la suite décisive' : 'Keep going — find the follow-up strike');
  String get altMateFollowup => isAr
      ? 'طريق مات إجباري بديل — أكمل الكش مات!'
      : (isFr ? 'Mat forcé alternatif — terminez !' : 'Alternate forced mate — finish it off!');
  String get checkmateSolved => isAr
      ? 'كش مات! أحسنت الحل'
      : (isFr ? 'Échec et mat ! Problème résolu' : 'Checkmate! Puzzle solved');
  String get brilliantSolved => isAr
      ? 'رائع! تم حل التكتيك'
      : (isFr ? 'Brillant ! Tactique résolue' : 'Brilliant! Puzzle solved');
  String get solvedCleanFirst => isAr
      ? 'حل متقن من المحاولة الأولى!'
      : (isFr ? 'Résolu du premier coup !' : 'Solved cleanly on the first attempt!');
  String get solvedWithPieceHint => isAr
      ? 'تم الحل بتلميح من المدرب برقوق'
      : (isFr ? 'Résolu avec l’indice de Barkok' : 'Solved with Barkok’s piece hint');
  String get solvedAfterRetry => isAr
      ? 'اكتمل بعد إعادة المحاولة — حُفظ للمراجعة'
      : (isFr ? 'Réussi après essai — gardé en révision' : 'Completed after retry — saved for review');
  String foundAltMate(String san) => isAr
      ? 'وجدتَ كش مات بديل وصحيح ($san)!'
      : (isFr ? 'Mat alternatif trouvé ($san) !' : 'Found alternate checkmate ($san)!');
  String wrongMoveTitle(String san) => isAr
      ? 'تمهّل — $san ليست النقلة الأقوى'
      : (isFr ? 'Pas tout à fait ($san)' : 'Wait — $san misses the best tactic');

  // Bottom bar buttons
  String get hintBtn => isAr ? 'تلميح' : (isFr ? 'Indice' : 'Hint');
  String get moveHintBtn => isAr ? 'اشرح' : (isFr ? 'Coup' : 'Explain');
  String get retryBtn => isAr ? 'إعادة' : (isFr ? 'Rejouer' : 'Retry');
  String get teachSolutionBtn => isAr ? 'علّمني' : (isFr ? 'Leçon' : 'Teach');
  String get analyzeBtn => isAr ? 'تحليل' : (isFr ? 'Analyse' : 'Analyze');
  String get statsBtn => isAr ? 'إحصائيات' : (isFr ? 'Stats' : 'Stats');
  String get nextBtn => isAr ? 'التالي' : (isFr ? 'Suivant' : 'Next');
  String get skipBtn => isAr ? 'تخطي' : (isFr ? 'Passer' : 'Skip');
  String get resumeBtn => isAr ? 'متابعة' : (isFr ? 'Reprendre' : 'Resume');
  String get analysisSandboxTitle =>
      isAr ? 'مساحة التحليل الحر' : (isFr ? 'Analyse Libre' : 'Analysis Sandbox');
  String get analysisSandboxSubtitle => isAr
      ? 'حرّك القطع بحرية لكلا الطرفين لتجربة التفريعات'
      : (isFr ? 'Jouez librement pour explorer les variantes' : 'Move pieces freely for both sides');
  String get coachLessonBtn =>
      isAr ? 'شرح برقوق' : (isFr ? 'Leçon Barkok' : 'Barkok Lesson');

  // Settings, Boards, Pieces & Notifications
  String get settingsSheetTitle => isAr
      ? 'الرقعة والقطع والمدرب برقوق'
      : (isFr ? 'Échiquier, Pièces & Coach' : 'Board, Pieces & Coach Settings');
  String get languageHeading =>
      isAr ? 'لغة التطبيق' : (isFr ? 'LANGUE DE L’APPLICATION' : 'APP LANGUAGE');
  String get themeModeLabel =>
      isAr ? 'المظهر' : (isFr ? 'Apparence' : 'Theme Mode');
  String get darkLabel => isAr ? 'داكن' : (isFr ? 'Sombre' : 'Dark');
  String get lightLabel => isAr ? 'فاتح' : (isFr ? 'Clair' : 'Light');
  String get boardPaletteHeading =>
      isAr ? 'ألوان رقعة الشطرنج' : (isFr ? 'COULEUR DE L’ÉCHIQUIER' : 'CHESSBOARD PALETTE');
  String get pieceStyleHeading => isAr
      ? 'شكل قطع الشطرنج (معاينة حية)'
      : (isFr ? 'STYLE DES PIÈCES (APERÇU VISUEL)' : 'CHESS PIECE STYLE (LIVE PREVIEW)');
  String get dailyNotificationsTitle => isAr
      ? 'تذكيرات برقوق اليومية (3 ألغاز يومياً)'
      : (isFr
          ? 'Rappels quotidiens de Barkok (3 problèmes/jour)'
          : 'Barkok Daily Reminders (3 puzzles/day)');
  String get dailyNotificationsSubtitle => isAr
      ? 'يذكّرك برقوق بلطف على مدار اليوم حتى تكمل 3 ألغاز يومياً'
      : (isFr
          ? 'Barkok vous relance jusqu’à ce que vos 3 problèmes du jour soient résolus'
          : 'Duolingo-style reminders that persist until you solve 3 puzzles each day');
  String get testNotificationBtn => isAr
      ? 'إرسال إشعار تجريبي من برقوق'
      : (isFr ? 'Tester une notification Barkok' : 'Send Test Barkok Notification');

  String pieceName(String roleLetter) {
    switch (roleLetter.toLowerCase()) {
      case 'p':
        return isAr ? 'البيدق' : (isFr ? 'Pion' : 'Pawn');
      case 'n':
        return isAr ? 'الحصان' : (isFr ? 'Cavalier' : 'Knight');
      case 'b':
        return isAr ? 'الفيل' : (isFr ? 'Fou' : 'Bishop');
      case 'r':
        return isAr ? 'الرخ' : (isFr ? 'Tour' : 'Rook');
      case 'q':
        return isAr ? 'الوزير' : (isFr ? 'Dame' : 'Queen');
      case 'k':
        return isAr ? 'الملك' : (isFr ? 'Roi' : 'King');
      default:
        return isAr ? 'القطعة' : (isFr ? 'Pièce' : 'Piece');
    }
  }

  String rankTitle(int tierIndex) {
    const en = [
      'Apprentice',
      'Club Challenger',
      'Tactical Striker',
      'Sharp Tactician',
      'Candidate Master',
      'Master Vision',
      'Grandmaster Eye',
    ];
    const fr = [
      'Apprenti',
      'Challenger de Club',
      'Attaquant Tactique',
      'Tacticien Aiguisé',
      'Candidat Maître',
      'Vision de Maître',
      'Œil de Grand Maître',
    ];
    const ar = [
      'مبتدئ طموح',
      'متحدي النادي',
      'مهاجم تكتيكي',
      'تكتيكي بارع',
      'مرشح أستاذ',
      'رؤية أستاذ',
      'عين الأستاذ الكبير',
    ];
    final idx = tierIndex.clamp(0, 6);
    if (isAr) return ar[idx];
    if (isFr) return fr[idx];
    return en[idx];
  }

  String categoryLabel(String enCategory) {
    switch (enCategory) {
      case 'Checkmates':
        return isAr ? 'أنماط الكش مات' : (isFr ? 'Échecs et Mat' : 'Checkmates');
      case 'Tactical Motifs':
        return isAr ? 'الضربات التكتيكية' : (isFr ? 'Motifs Tactiques' : 'Tactical Motifs');
      case 'Advanced Tactics':
        return isAr ? 'تكتيكات متقدمة' : (isFr ? 'Tactiques Avancées' : 'Advanced Tactics');
      case 'Game Phase':
        return isAr ? 'مراحل المباراة' : (isFr ? 'Phases de Jeu' : 'Game Phase');
      default:
        return enCategory;
    }
  }

  String boardPaletteName(String id) {
    switch (id) {
      case 'forest':
        return isAr ? 'الغابة' : (isFr ? 'Forêt' : 'Forest');
      case 'walnut':
        return isAr ? 'خشب الجوز' : (isFr ? 'Noyer' : 'Walnut');
      case 'slate':
        return isAr ? 'أردوازي' : (isFr ? 'Ardoise' : 'Slate');
      case 'amethyst':
        return isAr ? 'جمشت' : (isFr ? 'Améthyste' : 'Amethyst');
      case 'marble':
        return isAr ? 'رخامي' : (isFr ? 'Marbre' : 'Marble');
      case 'obsidian':
        return isAr ? 'بركاني داكن' : (isFr ? 'Obsidienne' : 'Obsidian');
      default:
        return id;
    }
  }

  String pieceSetName(String id) {
    switch (id) {
      case 'cburnett':
        return isAr ? 'كلاسيكي (Staunton)' : (isFr ? 'Classique' : 'Classic');
      case 'merida':
        return isAr ? 'بطولات (Merida)' : (isFr ? 'Tournoi' : 'Tournament');
      case 'staunty':
        return isAr ? 'خشبي عصري (Staunty)' : (isFr ? 'Moderne' : 'Modern');
      case 'maestro':
        return isAr ? 'مايسترو بارز' : (isFr ? 'Maestro' : 'Maestro');
      case 'alpha':
        return isAr ? 'ألفا بسيط' : (isFr ? 'Alpha' : 'Minimal');
      case 'horsey':
        return isAr ? 'مرح (Horsey)' : (isFr ? 'Horsey' : 'Playful');
      default:
        return id;
    }
  }

  String objectiveText(List<String> themes, bool showHint) {
    if (!showHint) {
      return isAr
          ? 'اعثر على النقلة الأفضل'
          : (isFr ? 'Trouvez le meilleur coup' : 'Find the best move');
    }
    if (themes.contains('mateIn1')) {
      return isAr ? 'كش مات في نقلة واحدة' : (isFr ? 'Mat en 1 coup' : 'Checkmate in 1');
    }
    if (themes.contains('mateIn2')) {
      return isAr ? 'كش مات في نقلتين' : (isFr ? 'Mat en 2 coups' : 'Checkmate in 2');
    }
    if (themes.contains('mateIn3')) {
      return isAr ? 'كش مات في 3 نقلات' : (isFr ? 'Mat en 3 coups' : 'Checkmate in 3');
    }
    if (themes.contains('mate')) {
      return isAr ? 'اعثر على الكش مات' : (isFr ? 'Trouvez le mat' : 'Find checkmate');
    }
    if (themes.contains('underPromotion')) {
      return isAr
          ? 'اعثر على النقلة الأفضل (تكتيك ترقية فرعية)'
          : (isFr ? 'Meilleur coup (sous-promotion)' : 'Find the best move (underpromotion)');
    }
    if (themes.contains('promotion')) {
      return isAr
          ? 'اعثر على النقلة الأفضل (تكتيك ترقية)'
          : (isFr ? 'Meilleur coup (promotion)' : 'Find the best move (promotion)');
    }
    return isAr
        ? 'اعثر على النقلة الأفضل'
        : (isFr ? 'Trouvez le meilleur coup' : 'Find the best move');
  }

  MotifLesson motif(String id) {
    final map = isAr ? _motifsAr : (isFr ? _motifsFr : _motifsEn);
    final found = map[id] ?? _motifsEn[id];
    if (found != null) return found;
    final spaced = id
        .replaceAllMapped(RegExp(r'([a-z])([A-Z])'), (m) => '${m[1]} ${m[2]}')
        .replaceAllMapped(RegExp(r'([a-zA-Z])(\d)'), (m) => '${m[1]} ${m[2]}');
    final clean = spaced.isEmpty
        ? id
        : '${spaced[0].toUpperCase()}${spaced.substring(1)}';
    return MotifLesson(
      label: clean,
      clue: isAr
          ? 'افحص كل نقلات الكش والأسر والتهديدات المباشرة بدقة.'
          : (isFr
              ? 'Examinez tous les échecs, prises et menaces directes.'
              : 'Scan checks, captures, and forcing threats carefully.'),
      takeaway: isAr
          ? 'احسب دائماً النقلات الإجبارية وردود الخصم الأقوى قبل التحريك.'
          : (isFr
              ? 'Calculez toujours les coups forçants en premier.'
              : 'Always calculate forcing checks, captures, and threats first.'),
    );
  }
}

const Map<String, MotifLesson> _motifsEn = {
  'mateIn1': MotifLesson(
    label: 'Mate in 1',
    clue: 'Scan every check! The enemy King has zero escape squares if you strike now.',
    takeaway: 'Always check direct checks first — one undefended square around the King ends the game.',
  ),
  'mateIn2': MotifLesson(
    label: 'Mate in 2',
    clue: 'Look for a forcing first check or sacrifice that strips the King of its last defender.',
    takeaway: 'In two-move mates, the first move narrows legal replies so the second move lands unstoppable mate.',
  ),
  'mateIn3': MotifLesson(
    label: 'Mate in 3',
    clue: 'Calculate forcing checks step by step without giving the enemy King a single free tempo.',
    takeaway: 'Coordinate two or more attackers to weave a mating net instead of chasing with one piece.',
  ),
  'backRankMate': MotifLesson(
    label: 'Back Rank Mate',
    clue: 'The enemy King is trapped behind its own pawns! Can a Rook or Queen invade the back rank?',
    takeaway: 'A King without an escape square ("luft") on the back rank is fatally vulnerable to heavy-piece invasion.',
  ),
  'smotheredMate': MotifLesson(
    label: 'Smothered Mate',
    clue: 'The enemy King is boxed in by its own pieces! A Knight check cannot be blocked.',
    takeaway: 'Only a Knight jumps over defenders — use enemy pieces as walls around their own King.',
  ),
  'mate': MotifLesson(
    label: 'All Checkmates',
    clue: 'Count the enemy King’s escape squares and coordinate your pieces into a mating net.',
    takeaway: 'Train your eye to map controlled squares around the King before counting material.',
  ),
  'fork': MotifLesson(
    label: 'Fork',
    clue: 'Spot two enemy targets (or the King and a loose piece) that one piece can attack simultaneously!',
    takeaway: 'Loose pieces and an exposed King on matching geometry are prime targets for forks.',
  ),
  'pin': MotifLesson(
    label: 'Pin',
    clue: 'An enemy piece shields their King or Queen along a line — pin it or pile another attacker onto it!',
    takeaway: 'A pinned piece cannot move safely and makes a weak defender — stack pressure on it.',
  ),
  'skewer': MotifLesson(
    label: 'Skewer',
    clue: 'Attack the enemy King or Queen along a line so when it flees, you win the piece behind it!',
    takeaway: 'A skewer is a reverse pin: hit the higher-value target first to clear the line.',
  ),
  'discoveredAttack': MotifLesson(
    label: 'Discovered Attack',
    clue: 'You have a hidden long-range piece behind one of yours — move the front piece with a direct threat!',
    takeaway: 'Discovered attacks create two simultaneous threats that one defensive move cannot parry.',
  ),
  'doubleCheck': MotifLesson(
    label: 'Double Check',
    clue: 'Trigger a discovered check where the moving piece ALSO gives check — forcing the King to flee!',
    takeaway: 'Against double check, neither piece can be captured or blocked: the King must move.',
  ),
  'hangingPiece': MotifLesson(
    label: 'Hanging Piece',
    clue: 'Count attackers vs defenders — your opponent left material undefended!',
    takeaway: 'After every opponent move, ask what square or piece just lost its defender.',
  ),
  'sacrifice': MotifLesson(
    label: 'Sacrifice',
    clue: 'Don’t fear giving up material! A bold strike breaks key defenders for mate or bigger gain.',
    takeaway: 'Tactical sacrifices trade material for tempo, open lines, or eliminating a vital defender.',
  ),
  'deflection': MotifLesson(
    label: 'Deflection',
    clue: 'One enemy piece guards a vital square. Force it away with a check or capture it cannot ignore!',
    takeaway: 'When one defender has two duties, attack it directly to overload and deflect it.',
  ),
  'attraction': MotifLesson(
    label: 'Attraction',
    clue: 'Decoy the enemy King or Queen onto an exposed square where a fork or mate awaits!',
    takeaway: 'Attraction sacrifices pull a key piece onto the exact square that ruins its defense.',
  ),
  'promotion': MotifLesson(
    label: 'Promotion',
    clue: 'Your passed pawn near the last rank is decisive! Clear or deflect the blocker to promote.',
    takeaway: 'Combine passed-pawn promotion threats with forcing checks to break blockades.',
  ),
  'underPromotion': MotifLesson(
    label: 'Underpromotion',
    clue: 'Pause before picking a Queen! Check if promoting to a Knight gives check/fork, or Rook avoids stalemate.',
    takeaway: 'Never auto-queen blindly — a Knight promotion can fork or mate where a Queen fails.',
  ),
  'trappedPiece': MotifLesson(
    label: 'Trapped Piece',
    clue: 'An enemy piece has zero safe retreat squares — attack it directly to win it!',
    takeaway: 'Track enemy pieces with restricted mobility; shutting their last exit wins material.',
  ),
  'intermezzo': MotifLesson(
    label: 'Intermezzo',
    clue: 'Before making the obvious recapture, check if you can insert a forcing check or threat first!',
    takeaway: 'Never recapture on autopilot — look for an in-between check (Zwischenzug) first.',
  ),
  'xRayAttack': MotifLesson(
    label: 'X-Ray Attack',
    clue: 'Look through the enemy piece on the file or diagonal — your heavy pieces support each other across it!',
    takeaway: 'Rooks, Bishops, and Queens project tactical power even through intervening pieces.',
  ),
  'quietMove': MotifLesson(
    label: 'Quiet Move',
    clue: 'Look beyond immediate checks — a calm non-capturing move sets up an unstoppable threat!',
    takeaway: 'Quiet moves after sacrifices are deadly because they cut off every escape silently.',
  ),
  'opening': MotifLesson(
    label: 'Opening',
    clue: 'Punish early opening mistakes — target f7/f2, an uncastled King, or loose minor pieces.',
    takeaway: 'An uncastled King in the center invites rapid sacrifices and double attacks.',
  ),
  'middlegame': MotifLesson(
    label: 'Middlegame',
    clue: 'Coordinate your active pieces! Look for checks, captures, and overloaded defenders.',
    takeaway: 'In sharp middlegames, initiative and piece coordination outweigh passive material.',
  ),
  'endgame': MotifLesson(
    label: 'Endgame',
    clue: 'Every tempo counts in the endgame — look for skewers, forks, king activity, and pawn races!',
    takeaway: 'With fewer pieces on the board, undefended pieces fall quickly to geometric tactics.',
  ),
  'oneMove': MotifLesson(
    label: 'One Move',
    clue: 'There is an immediate one-move strike available right now — scan all checks and loose pieces!',
    takeaway: 'Sharp single-move awareness stops blunders and punishes mistakes instantly.',
  ),
};

const Map<String, MotifLesson> _motifsFr = {
  'mateIn1': MotifLesson(
    label: 'Mat en 1',
    clue: 'Examinez chaque échec ! Le Roi adverse n’a plus de fuite si vous frappez la bonne case.',
    takeaway: 'Vérifiez toujours les échecs directs d’abord : une seule brèche autour du Roi suffit.',
  ),
  'mateIn2': MotifLesson(
    label: 'Mat en 2',
    clue: 'Cherchez un échec forçant ou un sacrifice qui élimine le dernier défenseur du Roi.',
    takeaway: 'Le premier coup réduit les réponses légales afin que le second porte un mat imparable.',
  ),
  'mateIn3': MotifLesson(
    label: 'Mat en 3',
    clue: 'Enchaînez les coups forçants sans laisser le moindre temps de répit au Roi adverse.',
    takeaway: 'Coordonnez plusieurs pièces pour tisser un réseau de mat complet.',
  ),
  'backRankMate': MotifLesson(
    label: 'Mat du couloir',
    clue: 'Le Roi adverse est coincé derrière ses pions ! Envahissez la dernière rangée.',
    takeaway: 'Un Roi sans case d’aération sur la 8e/1re rangée reste sous la menace constante d’un mat du couloir.',
  ),
  'smotheredMate': MotifLesson(
    label: 'Mat étouffé',
    clue: 'Le Roi adverse est enfermé par ses propres pièces ! Un échec de Cavalier est imparable.',
    takeaway: 'Seul le Cavalier saute par-dessus les défenseurs : utilisez l’encombrement adverse.',
  ),
  'mate': MotifLesson(
    label: 'Tous les mats',
    clue: 'Visualisez les cases de fuite du Roi adverse et coordonnez vos pièces vers le mat.',
    takeaway: 'Contrôlez les cases de fuite du Roi avant de compter le matériel.',
  ),
  'fork': MotifLesson(
    label: 'Fourchette',
    clue: 'Repérez deux pièces adverses (ou le Roi et une pièce libre) attaquables d’un seul coup !',
    takeaway: 'Les pièces non protégées alignées sur les sauts du Cavalier ou les lignes de la Dame invitent la fourchette.',
  ),
  'pin': MotifLesson(
    label: 'Clouage',
    clue: 'Une pièce adverse protège son Roi ou sa Dame : clouez-la ou ajoutez un attaquant dessus !',
    takeaway: 'Une pièce clouée ne peut bouger et défend très mal : accumulez la pression sur elle.',
  ),
  'skewer': MotifLesson(
    label: 'Enfilade',
    clue: 'Attaquez le Roi ou la Dame sur une ligne pour capturer la pièce placée juste derrière !',
    takeaway: 'L’enfilade frappe la pièce majeure en premier pour récolter celle qui se cache derrière.',
  ),
  'discoveredAttack': MotifLesson(
    label: 'Attaque à la découverte',
    clue: 'Bougez la pièce qui masque votre Tour, Fou ou Dame en créant une menace directe !',
    takeaway: 'Une attaque à la découverte crée deux menaces simultanées impossibles à parer d’un coup.',
  ),
  'doubleCheck': MotifLesson(
    label: 'Échec double',
    clue: 'Donnez un échec à la découverte où la pièce déplacée fait AUSSI échec !',
    takeaway: 'Face à un échec double, le Roi adverse est forcé de fuir : aucune parade n’est possible.',
  ),
  'hangingPiece': MotifLesson(
    label: 'Pièce en prise',
    clue: 'Comptez attaquants et défenseurs : une pièce adverse est restée sans protection !',
    takeaway: 'Demandez-vous toujours ce que le dernier coup adverse a laissé sans défense.',
  ),
  'sacrifice': MotifLesson(
    label: 'Sacrifice',
    clue: 'Osez céder du matériel pour ouvrir les lignes ou détruire le bouclier du Roi !',
    takeaway: 'Le sacrifice tactique convertit du matériel en initiative décisive ou en mat.',
  ),
  'deflection': MotifLesson(
    label: 'Déviation',
    clue: 'Éloignez le défenseur clé de sa case vitale par un échec ou une prise forcée !',
    takeaway: 'Un défenseur chargé de deux tâches finit par céder lorsqu’on l’attaque directement.',
  ),
  'attraction': MotifLesson(
    label: 'Attraction',
    clue: 'Attirez le Roi ou la Dame adverse sur une case vulnérable !',
    takeaway: 'Le sacrifice d’attraction place la cible sur la case idéale pour votre coup suivant.',
  ),
  'promotion': MotifLesson(
    label: 'Promotion',
    clue: 'Votre pion passé est proche du but ! Éliminez ou déviez le dernier obstacle.',
    takeaway: 'La menace d’une nouvelle Dame force souvent l’adversaire à céder du matériel.',
  ),
  'underPromotion': MotifLesson(
    label: 'Sous-promotion',
    clue: 'Attention avant de promouvoir en Dame ! Un Cavalier donne-t-il échec ou fourchette ?',
    takeaway: 'La sous-promotion en Cavalier ou Tour gagne là où la Dame provoquerait le pat ou manquerait l’échec.',
  ),
  'trappedPiece': MotifLesson(
    label: 'Pièce enfermée',
    clue: 'Une pièce adverse n’a plus de retraite sûre : attaquez-la tout de suite !',
    takeaway: 'Fermez la dernière porte de sortie des pièces adverses aventurées.',
  ),
  'intermezzo': MotifLesson(
    label: 'Coup intermédiaire',
    clue: 'Avant de reprendre automatiquement, insérez un échec ou une menace intermédiaire !',
    takeaway: 'Le coup intermédiaire (Zwischenzug) renverse les échanges apparemment forcés.',
  ),
  'xRayAttack': MotifLesson(
    label: 'Rayons X',
    clue: 'Vos pièces lourdes agissent à travers la pièce adverse sur la même ligne !',
    takeaway: 'Visualisez le soutien de vos pièces au-delà des obstacles interposés.',
  ),
  'quietMove': MotifLesson(
    label: 'Coup tranquille',
    clue: 'Cherchez un coup calme sans prise ni échec qui prépare une menace imparable !',
    takeaway: 'Un coup tranquille précis scelle souvent le réseau de mat après un sacrifice.',
  ),
  'opening': MotifLesson(
    label: 'Ouverture',
    clue: 'Exploitez f7/f2, le Roi resté au centre ou une pièce mineure non protégée.',
    takeaway: 'Le retard de développement et un Roi non roqué se paient comptant.',
  ),
  'middlegame': MotifLesson(
    label: 'Milieu de jeu',
    clue: 'Coordonnez vos pièces actives vers le Roi ou les défenseurs surchargés.',
    takeaway: 'L’activité coordonnée des pièces engendre naturellement les combinaisons.',
  ),
  'endgame': MotifLesson(
    label: 'Finale',
    clue: 'Calculez avec précision : fourchettes, enfilades, Roi actif et pions passés !',
    takeaway: 'En finale, la géométrie des pièces à longue portée domine les pièces isolées.',
  ),
  'oneMove': MotifLesson(
    label: 'Un seul coup',
    clue: 'Une frappe immédiate gagne sur-le-champ : vérifiez chaque échec et prise !',
    takeaway: 'Repérer les tactiques en un coup est la base d’un jeu solide.',
  ),
};

const Map<String, MotifLesson> _motifsAr = {
  'mateIn1': MotifLesson(
    label: 'كش مات في نقلة',
    clue: 'افحص كل نقلات الكش! الملك الخصم بلا مفر إذا وجهت الضربة للمربع الصحيح الآن.',
    takeaway: 'ابحث عن نقلات الكش المباشرة أولاً؛ مربع واحد غير محمي حول الملك يحسم المباراة.',
  ),
  'mateIn2': MotifLesson(
    label: 'كش مات في نقلتين',
    clue: 'ابحث عن كش إجباري أو تضحية تنتزع آخر مدافع عن ملك الخصم.',
    takeaway: 'في مات النقلتين، النقلة الأولى تُضيّق ردود الملك لتصبح الثانية قاضية.',
  ),
  'mateIn3': MotifLesson(
    label: 'كش مات في 3 نقلات',
    clue: 'احسب سلسلة الكش الإجبارية خطوة بخطوة دون منح الملك فرصة للهروب.',
    takeaway: 'نسّق قطعتين أو أكثر لبناء شبكة مات محكمة حول الملك.',
  ),
  'backRankMate': MotifLesson(
    label: 'مات الصف الأخير',
    clue: 'ملك الخصم محاصر خلف بيادقه في الصف الأخير! اقتحم الصف بالرخ أو الوزير.',
    takeaway: 'غياب مربع التنفس (Luft) خلف البيادق يجعل الملك فريسة سهلة في الصف الأخير.',
  ),
  'smotheredMate': MotifLesson(
    label: 'مات الخنق',
    clue: 'ملك الخصم محاط بقطعه الخاصة! كش الحصان لا يمكن صده أو اعتراضه.',
    takeaway: 'الحصان وحده يقفز فوق الحواجز؛ استثمر ازدحام قطع الخصم حول ملكه.',
  ),
  'mate': MotifLesson(
    label: 'جميع أنماط المات',
    clue: 'راقب مربعات هروب الملك ونسّق قطعك لإحكام شبكة الكش مات.',
    takeaway: 'ارسم في ذهنك المربعات المراقبة حول الملك قبل حساب التفوق المادي.',
  ),
  'fork': MotifLesson(
    label: 'شوكة (هجوم مزدوج)',
    clue: 'ابحث عن هدفين ثمينين للخصم يمكن تهديدهما معاً بنقلة واحدة!',
    takeaway: 'القطع غير المحمية مع ملك مكشوف تشكّل هدفاً مثالياً لشوكة الحصان أو الوزير.',
  ),
  'pin': MotifLesson(
    label: 'ربط (تثبيت)',
    clue: 'قطعة للخصم تقف درعاً أمام الملك أو الوزير؛ ثبّتها أو هاجمها بقطعة إضافية!',
    takeaway: 'القطعة المربوطة عاجزة عن الحركة وضعيفة في الدفاع؛ ضاعف الهجوم عليها.',
  ),
  'skewer': MotifLesson(
    label: 'سيخ (خطاف)',
    clue: 'هاجم الملك أو الوزير على خط مستقيم لتكسب القطعة الواقفة خلفه بعد هروبه!',
    takeaway: 'السيخ يضرب القطعة الأغلى أولاً ليجبرها على كشف القطعة التي وراءها.',
  ),
  'discoveredAttack': MotifLesson(
    label: 'هجوم بالكشف',
    clue: 'حرّك القطعة التي تحجب رخك أو فيلك أو وزيرك مع صنع تهديد مباشر!',
    takeaway: 'الهجوم بالكشف يصنع تهديدين متزامنين يعجز الخصم عن صدهما بنقلة واحدة.',
  ),
  'doubleCheck': MotifLesson(
    label: 'كش مزدوج',
    clue: 'أطلق كشاً بالكشف بحيث تعطي القطعة المتحركة كشاً أيضاً!',
    takeaway: 'أمام الكش المزدوج لا ينفع أسر ولا اعتراض؛ الملك مضطر للتحرك.',
  ),
  'hangingPiece': MotifLesson(
    label: 'قطعة معلّقة',
    clue: 'احسب المهاجمين والمدافعين؛ ترك الخصم قطعة بلا حماية كافية!',
    takeaway: 'اسأل دائماً بعد نقلة الخصم: أي قطعة فقدت حمايتها للتو؟',
  ),
  'sacrifice': MotifLesson(
    label: 'تضحية',
    clue: 'لا تتردد في التضحية لتحطيم دفاع الملك أو فتح الخطوط الحاسمة!',
    takeaway: 'التضحية التكتيكية تشتري المبادرة والخطوط المفتوحة مقابل مادة مؤقتة.',
  ),
  'deflection': MotifLesson(
    label: 'تشتيت المدافع',
    clue: 'أبعد القطعة المدافعة الوحيدة عن مربعها الحيوي بكش أو أسر إجباري!',
    takeaway: 'المدافع المثقل بمهمتين ينهار حين تهاجمه مباشرة.',
  ),
  'attraction': MotifLesson(
    label: 'استدراج',
    clue: 'استدرج ملك الخصم أو وزيره إلى مربع مكشوف تنتظره فيه ضربة قاضية!',
    takeaway: 'تضحية الاستدراج تضع قطعة الخصم في المربع الأسوأ لها هندسياً.',
  ),
  'promotion': MotifLesson(
    label: 'ترقية البيدق',
    clue: 'بيدقك السالك قريب من الصف الأخير! أزل العائق الأخير لترقيته.',
    takeaway: 'تهديد الترقية يجبر الخصم على التنازل عن موارده الدفاعية.',
  ),
  'underPromotion': MotifLesson(
    label: 'ترقية فرعية',
    clue: 'تمهّل قبل اختيار الوزير! هل الترقية إلى حصان تعطي شوكة/كشاً أو الرخ يمنع التعادل؟',
    takeaway: 'الترقية الذكية إلى حصان قد تحسم الدور بشوكة ملكية يفشل فيها الوزير.',
  ),
  'trappedPiece': MotifLesson(
    label: 'محاصرة قطعة',
    clue: 'قطعة للخصم بلا أي مربع تراجع آمن؛ هاجمها الآن لكسبها!',
    takeaway: 'أغلق المخرج الأخير أمام قطع الخصم المحشورة لتكسبها بسهولة.',
  ),
  'intermezzo': MotifLesson(
    label: 'نقلة بينية',
    clue: 'قبل الاسترداد المعتاد، هل يمكنك إدراج كش أو تهديد بيني أولاً؟',
    takeaway: 'النقلة البينية الإجبارية تقلب موازين التكسير لصالحك.',
  ),
  'xRayAttack': MotifLesson(
    label: 'أشعة سينية (X-Ray)',
    clue: 'قطعك الثقيلة تساند بعضها عبر قطعة الخصم الواقفة بينها على نفس الخط!',
    takeaway: 'استفد من قوة الأرخاخ والفيلة الممتدة عبر القطع الفاصلة.',
  ),
  'quietMove': MotifLesson(
    label: 'نقلة هادئة',
    clue: 'ابحث عن نقلة هادئة بلا كش أو أسر تُحكم الخناق وتصنع تهديداً لا يُصد!',
    takeaway: 'النقلات الهادئة الدقيقة بعد التضحية تغلق جميع مخارج النجاة.',
  ),
  'opening': MotifLesson(
    label: 'الافتتاح',
    clue: 'استغل نقاط الضعف المبكرة مثل f7/f2 أو بقاء الملك في الوسط بلا تبييت.',
    takeaway: 'إهمال الانتشار وتأخير التبييت يمنحان الخصم ضربات تكتيكية سريعة.',
  ),
  'middlegame': MotifLesson(
    label: 'وسط الدور',
    clue: 'نسّق قطعك النشيطة نحو الملك أو القطع المثقلة بالدفاع!',
    takeaway: 'تناغم القطع والمبادرة الهجومية يصنعان التفوق التكتيكي.',
  ),
  'endgame': MotifLesson(
    label: 'النهايات',
    clue: 'احسب بدقة: الشوكة، السيخ، نشاط الملك، وسباق البيادق السالكة!',
    takeaway: 'في النهايات تقل الحماية بين القطع فتزداد خطورة الهجمات الهندسية.',
  ),
  'oneMove': MotifLesson(
    label: 'حسم في نقلة',
    clue: 'توجد ضربة حاسمة من نقلة واحدة الآن؛ افحص كل كش وكل قطعة سائبة!',
    takeaway: 'دقة الملاحظة في النقلة الواحدة أساس القوة التكتيكية.',
  ),
};
