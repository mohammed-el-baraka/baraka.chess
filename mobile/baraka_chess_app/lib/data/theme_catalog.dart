class ThemeMeta {
  const ThemeMeta({
    required this.id,
    required this.label,
    required this.category,
  });

  final String id;
  final String label;
  final String category;
}

const List<ThemeMeta> kThemeCatalog = [
  ThemeMeta(id: 'mateIn1', label: 'Mate in 1', category: 'Checkmates'),
  ThemeMeta(id: 'mateIn2', label: 'Mate in 2', category: 'Checkmates'),
  ThemeMeta(id: 'mateIn3', label: 'Mate in 3', category: 'Checkmates'),
  ThemeMeta(id: 'backRankMate', label: 'Back Rank Mate', category: 'Checkmates'),
  ThemeMeta(id: 'smotheredMate', label: 'Smothered Mate', category: 'Checkmates'),
  ThemeMeta(id: 'mate', label: 'All Checkmates', category: 'Checkmates'),
  ThemeMeta(id: 'fork', label: 'Fork', category: 'Tactical Motifs'),
  ThemeMeta(id: 'pin', label: 'Pin', category: 'Tactical Motifs'),
  ThemeMeta(id: 'skewer', label: 'Skewer', category: 'Tactical Motifs'),
  ThemeMeta(id: 'discoveredAttack', label: 'Discovered Attack', category: 'Tactical Motifs'),
  ThemeMeta(id: 'doubleCheck', label: 'Double Check', category: 'Tactical Motifs'),
  ThemeMeta(id: 'hangingPiece', label: 'Hanging Piece', category: 'Tactical Motifs'),
  ThemeMeta(id: 'sacrifice', label: 'Sacrifice', category: 'Advanced Tactics'),
  ThemeMeta(id: 'deflection', label: 'Deflection', category: 'Advanced Tactics'),
  ThemeMeta(id: 'attraction', label: 'Attraction', category: 'Advanced Tactics'),
  ThemeMeta(id: 'promotion', label: 'Promotion', category: 'Advanced Tactics'),
  ThemeMeta(id: 'underPromotion', label: 'Underpromotion', category: 'Advanced Tactics'),
  ThemeMeta(id: 'trappedPiece', label: 'Trapped Piece', category: 'Advanced Tactics'),
  ThemeMeta(id: 'intermezzo', label: 'Intermezzo', category: 'Advanced Tactics'),
  ThemeMeta(id: 'xRayAttack', label: 'X-Ray Attack', category: 'Advanced Tactics'),
  ThemeMeta(id: 'quietMove', label: 'Quiet Move', category: 'Advanced Tactics'),
  ThemeMeta(id: 'opening', label: 'Opening', category: 'Game Phase'),
  ThemeMeta(id: 'middlegame', label: 'Middlegame', category: 'Game Phase'),
  ThemeMeta(id: 'endgame', label: 'Endgame', category: 'Game Phase'),
  ThemeMeta(id: 'oneMove', label: 'One Move', category: 'Game Phase'),
];

const List<String> kThemeCategories = [
  'Checkmates',
  'Tactical Motifs',
  'Advanced Tactics',
  'Game Phase',
];

final Map<String, ThemeMeta> _themeLookup = {
  for (final item in kThemeCatalog) item.id: item,
};

String getThemeLabel(String id) {
  final found = _themeLookup[id];
  if (found != null) return found.label;
  final spaced = id
      .replaceAllMapped(RegExp(r'([a-z])([A-Z])'), (m) => '${m[1]} ${m[2]}')
      .replaceAllMapped(RegExp(r'([a-zA-Z])(\d)'), (m) => '${m[1]} ${m[2]}');
  if (spaced.isEmpty) return id;
  return '${spaced[0].toUpperCase()}${spaced.substring(1)}';
}

String formatOpeningTag(String tag) {
  return tag.replaceAll('_', ' ').replaceAll('-', '–');
}

String getObjectiveText(List<String> themes, bool showHint) {
  if (!showHint) return 'Find the best move';
  if (themes.contains('mateIn1')) return 'Checkmate in 1';
  if (themes.contains('mateIn2')) return 'Checkmate in 2';
  if (themes.contains('mateIn3')) return 'Checkmate in 3';
  if (themes.contains('mate')) return 'Find checkmate';
  if (themes.contains('promotion')) return 'Find the best move (promotion tactic)';
  return 'Find the best move';
}
