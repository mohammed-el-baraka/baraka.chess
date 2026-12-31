import { getLocalizedMotif, type AppLanguage } from '../lib/i18n';

export type ThemeCategory = 'Checkmates' | 'Tactical Motifs' | 'Advanced Tactics' | 'Game Phase';

export interface ThemeMeta {
  id: string;
  label: string;
  category: ThemeCategory;
  shortDesc: string;
}

export const THEME_CATALOG: ThemeMeta[] = [
  // Checkmates
  { id: 'mateIn1', label: 'Mate in 1', category: 'Checkmates', shortDesc: 'Deliver checkmate in a single move' },
  { id: 'mateIn2', label: 'Mate in 2', category: 'Checkmates', shortDesc: 'Force checkmate within two moves' },
  { id: 'mateIn3', label: 'Mate in 3', category: 'Checkmates', shortDesc: 'Force checkmate within three moves' },
  { id: 'backRankMate', label: 'Back Rank Mate', category: 'Checkmates', shortDesc: 'Checkmate a trapped king on the back rank' },
  { id: 'smotheredMate', label: 'Smothered Mate', category: 'Checkmates', shortDesc: 'Knight mate against a boxed-in king' },
  { id: 'mate', label: 'All Checkmates', category: 'Checkmates', shortDesc: 'Any mating combination' },

  // Tactical Motifs
  { id: 'fork', label: 'Fork', category: 'Tactical Motifs', shortDesc: 'Attack two or more targets at once' },
  { id: 'pin', label: 'Pin', category: 'Tactical Motifs', shortDesc: 'Immobilize a piece shielding a higher-value target' },
  { id: 'skewer', label: 'Skewer', category: 'Tactical Motifs', shortDesc: 'Force a valuable piece to move and win what lies behind' },
  { id: 'discoveredAttack', label: 'Discovered Attack', category: 'Tactical Motifs', shortDesc: 'Unmask an attack by moving a blocking piece' },
  { id: 'doubleCheck', label: 'Double Check', category: 'Tactical Motifs', shortDesc: 'Check with two pieces simultaneously' },
  { id: 'hangingPiece', label: 'Hanging Piece', category: 'Tactical Motifs', shortDesc: 'Capture an undefended or blundered piece' },

  // Advanced Tactics
  { id: 'sacrifice', label: 'Sacrifice', category: 'Advanced Tactics', shortDesc: 'Give up material for mate or decisive gain' },
  { id: 'deflection', label: 'Deflection', category: 'Advanced Tactics', shortDesc: 'Lure an overloaded defender away from its duty' },
  { id: 'attraction', label: 'Attraction', category: 'Advanced Tactics', shortDesc: 'Decoy an enemy king or piece to a vulnerable square' },
  { id: 'promotion', label: 'Promotion', category: 'Advanced Tactics', shortDesc: 'Promote or underpromote a pawn decisively' },
  { id: 'underPromotion', label: 'Underpromotion', category: 'Advanced Tactics', shortDesc: 'Promote to a knight, rook, or bishop for mate or fork' },
  { id: 'trappedPiece', label: 'Trapped Piece', category: 'Advanced Tactics', shortDesc: 'Cut off all safe squares from an enemy piece' },
  { id: 'intermezzo', label: 'Intermezzo', category: 'Advanced Tactics', shortDesc: 'Insert an unexpected in-between move first' },
  { id: 'xRayAttack', label: 'X-Ray Attack', category: 'Advanced Tactics', shortDesc: 'Attack or defend through an intervening piece' },
  { id: 'quietMove', label: 'Quiet Move', category: 'Advanced Tactics', shortDesc: 'Win with a calm non-checking, non-capturing move' },

  // Game Phase
  { id: 'opening', label: 'Opening', category: 'Game Phase', shortDesc: 'Early-game tactical traps and blunders' },
  { id: 'middlegame', label: 'Middlegame', category: 'Game Phase', shortDesc: 'Complex piece play and king attacks' },
  { id: 'endgame', label: 'Endgame', category: 'Game Phase', shortDesc: 'Precision tactics with reduced material' },
  { id: 'oneMove', label: 'One Move', category: 'Game Phase', shortDesc: 'Single-move tactical shots' },
];

const THEME_MAP = new Map<string, ThemeMeta>(THEME_CATALOG.map((t) => [t.id, t]));

export function getThemeLabel(themeId: string, lang: AppLanguage = 'en'): string {
  if (lang !== 'en') {
    return getLocalizedMotif(themeId, lang).label;
  }
  const found = THEME_MAP.get(themeId);
  if (found) return found.label;
  return themeId
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([a-zA-Z])(\d)/g, '$1 $2')
    .replace(/^./, (s) => s.toUpperCase());
}

export function getThemeDescription(themeId: string, lang: AppLanguage = 'en'): string {
  if (lang !== 'en') {
    return getLocalizedMotif(themeId, lang).shortDesc;
  }
  return THEME_MAP.get(themeId)?.shortDesc ?? 'Tactical chess motif';
}

export function formatOpeningTag(tag: string): string {
  return tag.replace(/_/g, ' ').replace(/-/g, '–');
}

export function getObjectiveText(
  themes: string[],
  showHint: boolean,
  lang: AppLanguage = 'en',
): string {
  if (!showHint) {
    return lang === 'ar'
      ? 'اعثر على النقلة الأفضل'
      : lang === 'fr'
        ? 'Trouvez le meilleur coup'
        : 'Find the best move';
  }
  if (themes.includes('mateIn1')) {
    return lang === 'ar' ? 'كش مات في نقلة' : lang === 'fr' ? 'Mat en 1' : 'Checkmate in 1';
  }
  if (themes.includes('mateIn2')) {
    return lang === 'ar' ? 'كش مات في نقلتين' : lang === 'fr' ? 'Mat en 2' : 'Checkmate in 2';
  }
  if (themes.includes('mateIn3')) {
    return lang === 'ar' ? 'كش مات في 3 نقلات' : lang === 'fr' ? 'Mat en 3' : 'Checkmate in 3';
  }
  if (themes.includes('mate')) {
    return lang === 'ar' ? 'اعثر على الكش مات' : lang === 'fr' ? 'Trouvez le mat' : 'Find checkmate';
  }
  if (themes.includes('underPromotion')) {
    return lang === 'ar'
      ? 'النقلة الأفضل (تكتيك ترقية فرعية)'
      : lang === 'fr'
        ? 'Meilleur coup (sous-promotion)'
        : 'Find the best move (underpromotion)';
  }
  if (themes.includes('promotion')) {
    return lang === 'ar'
      ? 'النقلة الأفضل (تكتيك ترقية)'
      : lang === 'fr'
        ? 'Meilleur coup (promotion)'
        : 'Find the best move (promotion tactic)';
  }
  return lang === 'ar'
    ? 'اعثر على النقلة الأفضل'
    : lang === 'fr'
      ? 'Trouvez le meilleur coup'
      : 'Find the best move';
}
