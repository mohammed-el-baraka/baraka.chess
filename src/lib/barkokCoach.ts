import { Chess, type PieceSymbol, type Square } from 'chess.js';
import type { PlyNode, Puzzle } from '../types/puzzle';
import { UI_STRINGS, getLocalizedMotif, type AppLanguage } from './i18n';
import { parseUci } from './chessEngine';

const PRIMARY_MOTIF_PRIORITY = [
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

const PIECE_VAL: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 100,
};

export function pickPrimaryTeachingMotif(themes: string[]): string {
  for (const m of PRIMARY_MOTIF_PRIORITY) {
    if (themes.includes(m)) return m;
  }
  return themes[0] || 'middlegame';
}

/**
 * Generates Barkok's live radar clue BEFORE the player solves the move
 * (teaches what tactical pattern to look for without giving away coordinates!).
 */
export function buildPreSolveCoachTip(puzzle: Puzzle, lang: AppLanguage): string {
  const motifId = pickPrimaryTeachingMotif(puzzle.themes);
  return getLocalizedMotif(motifId, lang).clue;
}

/**
 * Stage 1 Hint: Names the actual piece, its square, and the tactical purpose!
 */
export function buildStage1CoachHint(
  currentFen: string,
  expectedUci: string,
  themes: string[],
  lang: AppLanguage,
): { title: string; detail: string } {
  const ui = UI_STRINGS[lang];
  const { from } = parseUci(expectedUci);
  const chess = new Chess(currentFen);
  const piece = chess.get(from as Square);
  const pieceName = piece ? ui.pieceNames[piece.type] : 'Piece';
  const sq = from.toUpperCase();
  const motif = getLocalizedMotif(pickPrimaryTeachingMotif(themes), lang);

  if (lang === 'ar') {
    return {
      title: `ركّز على ${pieceName} في المربع ${sq}`,
      detail: `فكرة (${motif.label}): ${motif.clue}`,
    };
  }
  if (lang === 'fr') {
    return {
      title: `Regardez votre ${pieceName} en ${sq}`,
      detail: `Idée (${motif.label}) : ${motif.clue}`,
    };
  }
  return {
    title: `Focus on your ${pieceName} on ${sq}`,
    detail: `Idea (${motif.label}): ${motif.clue}`,
  };
}

/**
 * Stage 2 Hint: Explains the exact move AND why it works tactically!
 */
export function buildStage2CoachHint(
  currentFen: string,
  expectedUci: string,
  themes: string[],
  lang: AppLanguage,
): { title: string; detail: string } {
  const ui = UI_STRINGS[lang];
  const { from, to, promotion } = parseUci(expectedUci);
  const chess = new Chess(currentFen);
  const moved = chess.move({
    from,
    to,
    ...(promotion ? { promotion } : {}),
  });

  const san = moved?.san ?? `${from.toUpperCase()}→${to.toUpperCase()}`;
  const isMate = chess.isCheckmate();
  const isCheck = chess.inCheck();
  const isCap = Boolean(moved?.captured);
  const promoName = promotion ? ui.pieceNames[promotion] : null;
  const motifLabel = getLocalizedMotif(pickPrimaryTeachingMotif(themes), lang).label;

  if (lang === 'ar') {
    const why = isMate
      ? 'تحسم الدور بكش مات مباشر لا مفر منه!'
      : promoName
        ? `الترقية إلى ${promoName} تصنع التهديد التكتيكي الحاسم (${motifLabel}).`
        : isCheck && isCap
          ? `أسر مع كش إجباري يحطم دفاع الخصم (${motifLabel}).`
          : isCheck
            ? `كش إجباري يضيّق خيارات الملك ويمهّد لضربة (${motifLabel}).`
            : isCap
              ? `تلتقط القطعة الحاسمة وتستثمر ثغرة (${motifLabel}).`
              : `نقلة دقيقة تفرض تهديد (${motifLabel}) لا يمكن صده.`;
    return {
      title: `العب ${san} (${from.toUpperCase()} → ${to.toUpperCase()})`,
      detail: why,
    };
  }

  if (lang === 'fr') {
    const why = isMate
      ? 'Ce coup inflige un échec et mat immédiat !'
      : promoName
        ? `La promotion en ${promoName} déclenche le motif gagnant (${motifLabel}).`
        : isCheck && isCap
          ? `Une prise sur échec qui force la réponse adverse (${motifLabel}).`
          : isCheck
            ? `Un échec forçant qui ouvre la voie au thème « ${motifLabel} ».`
            : isCap
              ? `Cette capture exploite directement le motif « ${motifLabel} ».`
              : `Ce coup précis crée une menace imparable (${motifLabel}).`;
    return {
      title: `Jouez ${san} (${from.toUpperCase()} → ${to.toUpperCase()})`,
      detail: why,
    };
  }

  const why = isMate
    ? 'This delivers immediate, unstoppable checkmate!'
    : promoName
      ? `Promoting to a ${promoName} unlocks the winning ${motifLabel.toLowerCase()} tactic.`
      : isCheck && isCap
        ? `A forcing capture with check that shatters the defense (${motifLabel}).`
        : isCheck
          ? `A forcing check that strips the opponent’s defense (${motifLabel}).`
          : isCap
            ? `Captures the key target and cashes in the ${motifLabel.toLowerCase()}.`
            : `Prepares an unstoppable ${motifLabel.toLowerCase()} threat.`;

  return {
    title: `Play ${san} (${from.toUpperCase()} → ${to.toUpperCase()})`,
    detail: why,
  };
}

/**
 * Diagnoses WHY the player's wrong legal move failed!
 * Checks for walking into mate-in-1, hanging the moved piece, wrong promotion piece, or slow non-forcing play.
 */
export function diagnoseWrongMove(
  fenBeforeMove: string,
  fenAfterWrongMove: string,
  wrongUci: string,
  expectedUci: string,
  themes: string[],
  lang: AppLanguage,
): string {
  // 1. Check if player picked the right squares (promotion) but wrong promotion piece!
  if (
    wrongUci.length === 5 &&
    expectedUci.length === 5 &&
    wrongUci.slice(0, 4) === expectedUci.slice(0, 4)
  ) {
    const targetPiece = UI_STRINGS[lang].pieceNames[expectedUci[4] as PieceSymbol];
    if (lang === 'ar') {
      return `المربع صحيح، لكن الترقية إلى وزير هنا خطأ! جرّب الترقية إلى ${targetPiece} لترى الفرق التكتيكي.`;
    }
    if (lang === 'fr') {
      return `Bonne case, mais mauvaise pièce de promotion ! Essayez plutôt de promouvoir en ${targetPiece}.`;
    }
    return `Right square, wrong promotion piece! Check what happens if you underpromote to a ${targetPiece} instead.`;
  }

  const after = new Chess(fenAfterWrongMove);
  const oppMoves = after.moves({ verbose: true });

  // 2. Check if opponent now has an immediate checkmate in 1!
  for (const m of oppMoves) {
    after.move(m);
    const mated = after.isCheckmate();
    after.undo();
    if (mated) {
      if (lang === 'ar') {
        return `حذارِ! هذه النقلة تسمح للخصم بكش مات فوري عبر (${m.san}). ابحث عن نقلة تحمي ملكك أو تبدأ بكش إجباري!`;
      }
      if (lang === 'fr') {
        return `Danger ! Ce coup permet à l’adversaire de mater immédiatement par ${m.san}. Cherchez un coup plus forçant !`;
      }
      return `Careful! That move allows immediate checkmate with ${m.san}. Look for a forcing check or defense!`;
    }
  }

  // 3. Check if the moved piece can be captured advantageously on its destination square
  const before = new Chess(fenBeforeMove);
  const destSq = wrongUci.slice(2, 4) as Square;
  const movedPiece = before.get(wrongUci.slice(0, 2) as Square);
  const capturedOnDest = before.get(destSq);
  if (movedPiece) {
    const movedVal = PIECE_VAL[movedPiece.type];
    const gainedVal = capturedOnDest ? PIECE_VAL[capturedOnDest.type] : 0;
    const punisher = oppMoves.find((m) => m.to === destSq);
    if (punisher && movedVal > gainedVal + 1) {
      if (lang === 'ar') {
        return `انتبه! الذهاب إلى ${destSq.toUpperCase()} يعرّض قطعتك للأسر عبر (${punisher.san}). افحص فكرة (${getLocalizedMotif(pickPrimaryTeachingMotif(themes), lang).label}).`;
      }
      if (lang === 'fr') {
        return `Attention ! Aller en ${destSq.toUpperCase()} expose votre pièce à ${punisher.san}. Cherchez le motif « ${getLocalizedMotif(pickPrimaryTeachingMotif(themes), lang).label} ».`;
      }
      return `Watch out — moving to ${destSq.toUpperCase()} lets the opponent reply ${punisher.san}! Look for a ${getLocalizedMotif(pickPrimaryTeachingMotif(themes), lang).label.toLowerCase()} instead.`;
    }
  }

  // 4. Contextual motif coaching
  const motif = getLocalizedMotif(pickPrimaryTeachingMotif(themes), lang);
  if (themes.includes('mate')) {
    if (lang === 'ar') {
      return `هذه النقلة تمنح الخصم وقتاً للهروب. تلميح برقوق (${motif.label}): ${motif.clue}`;
    }
    if (lang === 'fr') {
      return `Ce coup laisse une porte de sortie au Roi. Conseil (${motif.label}) : ${motif.clue}`;
    }
    return `That gives the enemy King breathing room. Barkok’s clue (${motif.label}): ${motif.clue}`;
  }

  if (lang === 'ar') {
    return `يوجد فوز أقوى بكثير! فكّر في (${motif.label}): ${motif.clue}`;
  }
  if (lang === 'fr') {
    return `Il existe une suite bien plus forte ! Pensez « ${motif.label} » : ${motif.clue}`;
  }
  return `There’s a much stronger knockout! Think "${motif.label}": ${motif.clue}`;
}

export interface TacticalLessonSummary {
  headline: string;
  explanation: string;
  takeaway: string;
  primaryMotifLabel: string;
}

/**
 * Generates Barkok's complete post-solve / post-reveal tactical lesson
 * explaining HOW the combination worked and the takeaway rule for real games.
 */
export function buildPostPuzzleLesson(
  puzzle: Puzzle,
  timeline: PlyNode[],
  lang: AppLanguage,
): TacticalLessonSummary {
  const primaryId = pickPrimaryTeachingMotif(puzzle.themes);
  const primary = getLocalizedMotif(primaryId, lang);

  const secondaryLabels = puzzle.themes
    .filter((t) => t !== primaryId && t !== 'mate' && t !== 'oneMove')
    .slice(0, 2)
    .map((t) => getLocalizedMotif(t, lang).label);

  const setupSan = timeline[1]?.san ?? '';
  const firstUserSan = timeline[2]?.san ?? '';
  const finalNode = timeline[timeline.length - 1];
  const finalSan = finalNode?.san ?? firstUserSan;
  const isMultiMove = timeline.length > 3;

  if (lang === 'ar') {
    const comboTags =
      secondaryLabels.length > 0 ? ` مع (${secondaryLabels.join(' + ')})` : '';
    const explanation = isMultiMove
      ? `بعد نقلة الخصم (${setupSan})، تبدأ الضربة الحاسمة بـ (${firstUserSan}) لتوظيف فكرة «${primary.label}»${comboTags}، مما يجبر الخصم على التراجع حتى الحسم بـ (${finalSan}).`
      : `نقلة الخصم (${setupSan}) تركت ثغرة تكتيكية مباشرة؛ النقلة (${firstUserSan}) تستثمر نمط «${primary.label}»${comboTags} لحسم الموقف فوراً.`;

    return {
      headline: `تحليل برقوق: ${primary.label}`,
      explanation,
      takeaway: primary.takeaway,
      primaryMotifLabel: primary.label,
    };
  }

  if (lang === 'fr') {
    const comboTags =
      secondaryLabels.length > 0 ? ` combiné à ${secondaryLabels.join(' + ')}` : '';
    const explanation = isMultiMove
      ? `Après l’erreur adverse ${setupSan}, le coup clé ${firstUserSan} exploite le thème « ${primary.label} »${comboTags} et force la ligne gagnante jusqu’à ${finalSan}.`
      : `Le coup adverse ${setupSan} a créé une faille immédiate : ${firstUserSan} applique le motif « ${primary.label} »${comboTags} de manière décisive.`;

    return {
      headline: `Analyse de Barkok : ${primary.label}`,
      explanation,
      takeaway: primary.takeaway,
      primaryMotifLabel: primary.label,
    };
  }

  const comboTags =
    secondaryLabels.length > 0 ? ` paired with ${secondaryLabels.join(' + ')}` : '';
  const explanation = isMultiMove
    ? `After the opponent’s ${setupSan}, playing ${firstUserSan} unleashes ${primary.label}${comboTags} — forcing every reply down the line until ${finalSan} seals it.`
    : `The opponent’s ${setupSan} created an instant weakness, and ${firstUserSan} punishes it cleanly using ${primary.label}${comboTags}.`;

  return {
    headline: `Barkok’s Breakdown: ${primary.label}`,
    explanation,
    takeaway: primary.takeaway,
    primaryMotifLabel: primary.label,
  };
}
