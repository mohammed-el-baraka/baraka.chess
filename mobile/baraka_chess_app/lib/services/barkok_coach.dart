import 'package:dartchess/dartchess.dart';
import '../l10n/app_strings.dart';
import '../models/puzzle.dart';
import 'chess_engine.dart';

const List<String> _primaryMotifPriority = [
  'smotheredMate',
  'underPromotion',
  'doubleCheck',
  'backRankMate',
  'skewer',
  'pin',
  'fork',
  'deflection',
  'attraction',
  'discoveredAttack',
  'xRayAttack',
  'intermezzo',
  'trappedPiece',
  'quietMove',
  'sacrifice',
  'promotion',
  'hangingPiece',
  'mateIn1',
  'mateIn2',
  'mateIn3',
  'mate',
];

int _roleValue(Role? role) {
  return switch (role) {
    Role.pawn => 1,
    Role.knight || Role.bishop => 3,
    Role.rook => 5,
    Role.queen => 9,
    Role.king => 100,
    null => 0,
  };
}

String pickPrimaryTeachingMotif(List<String> themes) {
  for (final m in _primaryMotifPriority) {
    if (themes.contains(m)) return m;
  }
  return themes.isNotEmpty ? themes.first : 'middlegame';
}

class TacticalLessonSummary {
  const TacticalLessonSummary({
    required this.headline,
    required this.explanation,
    required this.takeaway,
    required this.primaryMotifLabel,
  });

  final String headline;
  final String explanation;
  final String takeaway;
  final String primaryMotifLabel;
}

class BarkokCoach {
  /// Returns Barkok's tactical radar clue for the active position (no coordinate spoilers).
  static String buildPreSolveClue(Puzzle puzzle, AppStrings s) {
    final motifId = pickPrimaryTeachingMotif(puzzle.themes);
    return s.motif(motifId).clue;
  }

  /// Stage 1 Hint: Identifies the actual piece + square + the tactical motif idea!
  static ({String title, String detail}) buildStage1Hint({
    required String currentFen,
    required NormalMove expectedMove,
    required List<String> themes,
    required AppStrings s,
  }) {
    final pos = positionFromFen(currentFen);
    final role = pos.board.roleAt(expectedMove.from);
    final pieceLabel = s.pieceName(role?.letter ?? '');
    final sq = expectedMove.from.name.toUpperCase();
    final lesson = s.motif(pickPrimaryTeachingMotif(themes));

    if (s.isAr) {
      return (
        title: 'ركّز على $pieceLabel في المربع $sq',
        detail: 'فكرة (${lesson.label}): ${lesson.clue}',
      );
    }
    if (s.isFr) {
      return (
        title: 'Activez votre $pieceLabel en $sq',
        detail: 'Idée (${lesson.label}) : ${lesson.clue}',
      );
    }
    return (
      title: 'Focus on your $pieceLabel on $sq',
      detail: 'Idea (${lesson.label}): ${lesson.clue}',
    );
  }

  /// Stage 2 Hint: Explains the exact winning move AND why it works tactically!
  static ({String title, String detail}) buildStage2Hint({
    required String currentFen,
    required NormalMove expectedMove,
    required List<String> themes,
    required AppStrings s,
  }) {
    final pos = positionFromFen(currentFen);
    final isCap = pos.board.pieceAt(expectedMove.to) != null ||
        (pos.board.roleAt(expectedMove.from) == Role.pawn &&
            expectedMove.from.file != expectedMove.to.file);
    final (nextPos, san) = pos.makeSan(expectedMove);
    final isMate = nextPos.isCheckmate;
    final isCheck = nextPos.isCheck;
    final promoName = expectedMove.promotion != null
        ? s.pieceName(expectedMove.promotion!.letter)
        : null;
    final motifLabel = s.motif(pickPrimaryTeachingMotif(themes)).label;
    final fromSq = expectedMove.from.name.toUpperCase();
    final toSq = expectedMove.to.name.toUpperCase();

    if (s.isAr) {
      final why = isMate
          ? 'تحسم الدور بكش مات مباشر لا مفر منه!'
          : promoName != null
              ? 'الترقية إلى $promoName تصنع الضربة التكتيكية ($motifLabel).'
              : (isCheck && isCap)
                  ? 'أسر مع كش إجباري يحطم دفاع الخصم ($motifLabel).'
                  : isCheck
                      ? 'كش إجباري يفتح الطريق أمام فكرة ($motifLabel).'
                      : isCap
                          ? 'تلتقط القطعة الحاسمة وتستثمر ($motifLabel).'
                          : 'نقلة دقيقة تفرض تهديد ($motifLabel) لا يُصد.';
      return (title: 'العب $san ($fromSq → $toSq)', detail: why);
    }

    if (s.isFr) {
      final why = isMate
          ? 'Ce coup inflige un échec et mat immédiat !'
          : promoName != null
              ? 'La promotion en $promoName déclenche le gain ($motifLabel).'
              : (isCheck && isCap)
                  ? 'Une prise sur échec qui disloque la défense ($motifLabel).'
                  : isCheck
                      ? 'Un échec forçant qui lance le motif « $motifLabel ».'
                      : isCap
                          ? 'Capture la cible clé du motif « $motifLabel ».'
                          : 'Prépare une menace imparable ($motifLabel).';
      return (title: 'Jouez $san ($fromSq → $toSq)', detail: why);
    }

    final why = isMate
        ? 'This delivers immediate, unstoppable checkmate!'
        : promoName != null
            ? 'Promoting to a $promoName unlocks the winning ${motifLabel.toLowerCase()} tactic.'
            : (isCheck && isCap)
                ? 'A forcing capture with check that shatters the defense ($motifLabel).'
                : isCheck
                    ? 'A forcing check that strips the enemy defense ($motifLabel).'
                    : isCap
                        ? 'Captures the key target via ${motifLabel.toLowerCase()}.'
                        : 'Sets up an unstoppable ${motifLabel.toLowerCase()} threat.';
    return (title: 'Play $san ($fromSq → $toSq)', detail: why);
  }

  /// Diagnoses WHY the player's wrong move failed (mate-in-1 blunder, hung piece,
  /// wrong underpromotion piece, or missed tactical motif).
  static String diagnoseWrongMove({
    required String fenBefore,
    required String? fenAfterWrong,
    required NormalMove candidateMove,
    required String expectedUci,
    required List<String> themes,
    required AppStrings s,
  }) {
    final wrongUci = candidateMove.uci;

    // 1. Right promotion square, wrong promotion piece!
    if (wrongUci.length == 5 &&
        expectedUci.length == 5 &&
        wrongUci.substring(0, 4) == expectedUci.substring(0, 4)) {
      final targetPiece = s.pieceName(expectedUci[4]);
      if (s.isAr) {
        return 'المربع صحيح، لكن اختيار قطعة الترقية غير دقيق! جرّب الترقية إلى $targetPiece.';
      }
      if (s.isFr) {
        return 'Bonne case, mais mauvaise pièce ! Essayez plutôt la sous-promotion en $targetPiece.';
      }
      return 'Right square, wrong promotion piece! Try underpromoting to a $targetPiece instead.';
    }

    if (fenAfterWrong != null) {
      final after = positionFromFen(fenAfterWrong);
      final legalMap = after.legalMoves;

      // 2. Check if opponent now has an immediate checkmate in 1!
      for (final entry in legalMap.entries) {
        for (final dest in entry.value.squares) {
          final m = NormalMove(from: entry.key, to: dest);
          if (after.isLegal(m)) {
            final (afterOpp, oppSan) = after.makeSan(m);
            if (afterOpp.isCheckmate) {
              if (s.isAr) {
                return 'حذارِ! هذه النقلة تسمح للخصم بكش مات فوري ($oppSan). احمِ ملكك أو ابدأ بكش إجباري!';
              }
              if (s.isFr) {
                return 'Danger ! Ce coup permet à l’adversaire de mater immédiatement par $oppSan !';
              }
              return 'Careful! That move walks straight into checkmate ($oppSan). Look for a forcing check first!';
            }
          }
        }
      }

      // 3. Check if destination square loses material immediately
      final before = positionFromFen(fenBefore);
      final movedVal = _roleValue(before.board.roleAt(candidateMove.from));
      final gainedVal = _roleValue(before.board.roleAt(candidateMove.to));
      if (movedVal > gainedVal + 1) {
        for (final entry in legalMap.entries) {
          if (entry.value.squares.contains(candidateMove.to)) {
            final punisher = NormalMove(from: entry.key, to: candidateMove.to);
            if (after.isLegal(punisher)) {
              final (_, capSan) = after.makeSan(punisher);
              final sq = candidateMove.to.name.toUpperCase();
              if (s.isAr) {
                return 'انتبه! الذهاب إلى $sq يعرّض قطعتك للأسر عبر ($capSan). ابحث عن ضربة أقوى!';
              }
              if (s.isFr) {
                return 'Attention ! Aller en $sq expose votre pièce à $capSan.';
              }
              return 'Watch out — moving to $sq lets the opponent capture with $capSan!';
            }
          }
        }
      }
    }

    // 4. Contextual motif clue
    final lesson = s.motif(pickPrimaryTeachingMotif(themes));
    if (s.isAr) {
      return 'فكّر مع برقوق (${lesson.label}): ${lesson.clue}';
    }
    if (s.isFr) {
      return 'Indice Barkok (${lesson.label}) : ${lesson.clue}';
    }
    return 'Barkok’s clue (${lesson.label}): ${lesson.clue}';
  }

  /// Complete post-solve / post-reveal tactical lesson card.
  static TacticalLessonSummary buildPostPuzzleLesson({
    required Puzzle puzzle,
    required List<PlyNode> timeline,
    required AppStrings s,
  }) {
    final primaryId = pickPrimaryTeachingMotif(puzzle.themes);
    final primary = s.motif(primaryId);

    final secondaryLabels = puzzle.themes
        .where((t) => t != primaryId && t != 'mate' && t != 'oneMove')
        .take(2)
        .map((t) => s.motif(t).label)
        .toList();

    final setupSan = timeline.length > 1 ? (timeline[1].san ?? '') : '';
    final firstUserSan = timeline.length > 2 ? (timeline[2].san ?? '') : '';
    final finalSan = timeline.isNotEmpty ? (timeline.last.san ?? firstUserSan) : firstUserSan;
    final isMulti = timeline.length > 3;

    if (s.isAr) {
      final extra = secondaryLabels.isNotEmpty
          ? ' مع (${secondaryLabels.join(' + ')})'
          : '';
      final exp = isMulti
          ? 'بعد نقلة الخصم ($setupSan)، تبدأ الضربة بـ ($firstUserSan) لتفعيل «${primary.label}»$extra وإجبار الخصم حتى الحسم بـ ($finalSan).'
          : 'نقلة الخصم ($setupSan) فتحت ثغرة فورية، والنقلة ($firstUserSan) استثمرت نمط «${primary.label}»$extra لحسم الموقف.';
      return TacticalLessonSummary(
        headline: 'درس برقوق: ${primary.label}',
        explanation: exp,
        takeaway: primary.takeaway,
        primaryMotifLabel: primary.label,
      );
    }

    if (s.isFr) {
      final extra = secondaryLabels.isNotEmpty
          ? ' combiné à ${secondaryLabels.join(' + ')}'
          : '';
      final exp = isMulti
          ? 'Après $setupSan, le coup clé $firstUserSan déclenche « ${primary.label} »$extra et force la variante jusqu’à $finalSan.'
          : 'L’erreur adverse $setupSan est immédiatement punie par $firstUserSan grâce au thème « ${primary.label} »$extra.';
      return TacticalLessonSummary(
        headline: 'Leçon de Barkok : ${primary.label}',
        explanation: exp,
        takeaway: primary.takeaway,
        primaryMotifLabel: primary.label,
      );
    }

    final extra = secondaryLabels.isNotEmpty
        ? ' paired with ${secondaryLabels.join(' + ')}'
        : '';
    final exp = isMulti
        ? 'After the opponent’s $setupSan, playing $firstUserSan unleashes ${primary.label}$extra — forcing every reply down to $finalSan.'
        : 'The opponent’s $setupSan left an immediate tactical gap, and $firstUserSan punishes it cleanly via ${primary.label}$extra.';
    return TacticalLessonSummary(
      headline: 'Barkok’s Lesson: ${primary.label}',
      explanation: exp,
      takeaway: primary.takeaway,
      primaryMotifLabel: primary.label,
    );
  }
}
