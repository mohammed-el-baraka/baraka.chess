export type AppLanguage = 'en' | 'fr' | 'ar';

export function detectDefaultLanguage(): AppLanguage {
  if (typeof navigator === 'undefined') return 'en';
  const raw = (navigator.language || 'en').toLowerCase();
  if (raw.startsWith('ar')) return 'ar';
  if (raw.startsWith('fr')) return 'fr';
  return 'en';
}

export function isRtlLanguage(lang: AppLanguage): boolean {
  return lang === 'ar';
}

export const LANGUAGE_OPTIONS: Array<{ id: AppLanguage; label: string; short: string }> = [
  { id: 'en', label: 'English', short: 'EN' },
  { id: 'fr', label: 'Français', short: 'FR' },
  { id: 'ar', label: 'العربية', short: 'ع' },
];

export interface MotifTeaching {
  label: string;
  shortDesc: string;
  clue: string;
  takeaway: string;
}

const MOTIF_TEACHINGS: Record<AppLanguage, Record<string, MotifTeaching>> = {
  en: {
    mateIn1: {
      label: 'Mate in 1',
      shortDesc: 'Deliver checkmate in a single move',
      clue: 'Scan every check! The enemy King has no safe escape if you strike the right square right now.',
      takeaway: 'Always check all forcing checks first — one undefended square around the King ends the game immediately.',
    },
    mateIn2: {
      label: 'Mate in 2',
      shortDesc: 'Force checkmate within two moves',
      clue: 'Look for a forcing first check or sacrifice that strips the enemy King of its last defender or flight square.',
      takeaway: 'In two-move mates, the first move narrows the King’s legal replies so the second move lands unstoppable mate.',
    },
    mateIn3: {
      label: 'Mate in 3',
      shortDesc: 'Force checkmate within three moves',
      clue: 'Calculate forcing checks step by step — chase or box in the enemy King without giving them a single tempo to breathe.',
      takeaway: 'Multi-move mating nets work by forcing every reply: coordinate two or more attackers rather than chasing with one piece.',
    },
    backRankMate: {
      label: 'Back Rank Mate',
      shortDesc: 'Checkmate a trapped king on the back rank',
      clue: 'Notice the enemy King is trapped behind its own pawns on the back rank! Can a Rook or Queen invade the 1st/8th rank?',
      takeaway: 'A King without a "luft" escape square on the back rank is fatally vulnerable to heavy-piece invasion or deflection.',
    },
    smotheredMate: {
      label: 'Smothered Mate',
      shortDesc: 'Knight mate against a boxed-in king',
      clue: 'The enemy King is surrounded by its own pieces! A Knight check (often set up by a Queen sacrifice) cannot be blocked.',
      takeaway: 'Only a Knight can jump over a wall of defenders — sacrifice material to box the enemy King in with its own pieces.',
    },
    mate: {
      label: 'All Checkmates',
      shortDesc: 'Any forcing checkmate combination',
      clue: 'Count the enemy King’s escape squares and look at which pieces can coordinate a decisive mating net.',
      takeaway: 'Checkmate patterns repeat across thousands of games — train your eye to see escape squares before counting material.',
    },
    fork: {
      label: 'Fork',
      shortDesc: 'Attack two or more targets at once',
      clue: 'Look for two high-value enemy pieces (or the King and a loose piece) standing on squares a single piece can attack together!',
      takeaway: 'Undefended pieces and an exposed King on the same color complex are prime targets for Knight, Queen, and Pawn forks.',
    },
    pin: {
      label: 'Pin',
      shortDesc: 'Immobilize a piece shielding a higher-value target',
      clue: 'Spot an enemy piece lined up directly in front of their King or Queen — immobilize it or pile up pressure on the pinned piece!',
      takeaway: 'Remember: a pinned piece cannot legally (or safely) move, AND it makes a terrible defender! Pile attackers onto it.',
    },
    skewer: {
      label: 'Skewer',
      shortDesc: 'Force a valuable piece to move and win what lies behind',
      clue: 'Line up a Bishop, Rook, or Queen against the enemy King or Queen so when it flees, you capture the piece hiding behind it!',
      takeaway: 'A skewer is an inside-out pin: attack the more valuable piece first so it is forced out of the way.',
    },
    discoveredAttack: {
      label: 'Discovered Attack',
      shortDesc: 'Unmask an attack by moving a blocking piece',
      clue: 'You have a hidden sniper (Rook, Bishop, or Queen) behind one of your own pieces! Move the front piece with a threat or check.',
      takeaway: 'Discovered attacks hit two places at once — move the front piece to create a threat while unveiling the piece behind.',
    },
    doubleCheck: {
      label: 'Double Check',
      shortDesc: 'Check with two pieces simultaneously',
      clue: 'Unleash a discovered check where the moving piece ALSO gives check! Against double check, the enemy King MUST move.',
      takeaway: 'Double check is the deadliest weapon in chess: neither attacker can be captured or blocked — the King is forced to flee.',
    },
    hangingPiece: {
      label: 'Hanging Piece',
      shortDesc: 'Capture an undefended or blundered piece',
      clue: 'Count attackers vs defenders carefully — the opponent left material loose or under-protected!',
      takeaway: 'Before every move, ask: "What did my opponent’s last move leave undefended?"',
    },
    sacrifice: {
      label: 'Sacrifice',
      shortDesc: 'Give up material for mate or decisive gain',
      clue: 'Don’t fear giving up material! A bold capture or check rips open key defenders and wins everything back with interest.',
      takeaway: 'Tactical sacrifices trade temporary material for time, open lines, or removing the enemy King’s key defender.',
    },
    deflection: {
      label: 'Deflection',
      shortDesc: 'Lure an overloaded defender away from its duty',
      clue: 'One enemy piece is guarding a critical square or piece. Force it away with a check, capture, or threat it cannot ignore!',
      takeaway: 'When one defender has two jobs, attack it directly to overload and deflect it from its main duty.',
    },
    attraction: {
      label: 'Attraction',
      shortDesc: 'Decoy an enemy king or piece to a vulnerable square',
      clue: 'Lure the enemy King or Queen onto a fatal square where a fork, skewer, or checkmate awaits!',
      takeaway: 'Attraction sacrifices pull a valuable piece onto a square it never wanted to step on.',
    },
    promotion: {
      label: 'Promotion',
      shortDesc: 'Advance or promote a passed pawn decisively',
      clue: 'Your passed pawn near the 8th/1st rank is worth a Queen! Clear or deflect the blockade to push it home.',
      takeaway: 'An advanced passed pawn ties down enemy pieces — combine promotion threats with tactics to break through.',
    },
    underPromotion: {
      label: 'Underpromotion',
      shortDesc: 'Promote to a knight, rook, or bishop for mate or fork',
      clue: 'Wait before picking a Queen! Check whether promoting to a Knight delivers an immediate fork/check, or a Rook avoids stalemate.',
      takeaway: 'Never auto-queen out of habit! A Knight promotion can fork or deliver smothered mate where a Queen fails.',
    },
    trappedPiece: {
      label: 'Trapped Piece',
      shortDesc: 'Cut off all safe squares from an enemy piece',
      clue: 'An enemy piece has wandered into tight quarters with no safe retreat — attack it now to win it cleanly!',
      takeaway: 'Always track enemy pieces with limited mobility; cutting off their last exit wins material almost by force.',
    },
    intermezzo: {
      label: 'Intermezzo',
      shortDesc: 'Insert an unexpected in-between move first',
      clue: 'Before making the "automatic" recapture, check if you can insert a forcing check or threat (Zwischenzug) first!',
      takeaway: 'Never recapture on autopilot! Always look for an in-between check that improves your position before taking back.',
    },
    xRayAttack: {
      label: 'X-Ray Attack',
      shortDesc: 'Attack or defend through an intervening piece',
      clue: 'Look *through* the enemy piece on the file, rank, or diagonal — your heavy pieces support each other right through it!',
      takeaway: 'Rooks, Bishops, and Queens exert power even through enemy pieces along shared lines.',
    },
    quietMove: {
      label: 'Quiet Move',
      shortDesc: 'Win with a calm non-checking, non-capturing move',
      clue: 'Checks and captures aren’t the whole story here — look for a calm, unstoppable move that prepares mate or traps a piece!',
      takeaway: 'The hardest moves to spot in chess are quiet moves after a sacrifice that create threats with no defense.',
    },
    opening: {
      label: 'Opening',
      shortDesc: 'Early-game tactical traps and blunders',
      clue: 'Punish early opening neglect! Look at vulnerable f7/f2 squares, uncastled Kings, and loose minor pieces.',
      takeaway: 'Early in the game, an uncastled King on the e-file is a magnet for center sacrifices and forks.',
    },
    middlegame: {
      label: 'Middlegame',
      shortDesc: 'Complex piece coordination and king attacks',
      clue: 'Coordinate your active pieces! Look at checks, captures, and overloaded defenders in the heart of the battle.',
      takeaway: 'In sharp middlegames, piece activity and tempo matter far more than passive material.',
    },
    endgame: {
      label: 'Endgame',
      shortDesc: 'Precision calculation with reduced material',
      clue: 'With fewer pieces left, every tempo counts — look for geometric forks, skewers, king activity, and pawn races!',
      takeaway: 'Endgames reward exact calculation: loose pieces have fewer defenders, making forks and skewers lethal.',
    },
    oneMove: {
      label: 'One Move',
      shortDesc: 'Single-move decisive tactical strikes',
      clue: 'There is an immediate one-move knockout right now — scan every check and undefended target!',
      takeaway: 'Sharp one-move vision prevents blunders and cashes in your opponent’s mistakes instantly.',
    },
  },
  fr: {
    mateIn1: {
      label: 'Mat en 1',
      shortDesc: 'Faire échec et mat en un seul coup',
      clue: 'Examinez tous les échecs ! Le Roi adverse n’a aucune case de fuite si vous frappez au bon endroit.',
      takeaway: 'Vérifiez toujours les échecs directs en premier : une seule faiblesse autour du Roi termine la partie.',
    },
    mateIn2: {
      label: 'Mat en 2',
      shortDesc: 'Forcer l’échec et mat en deux coups',
      clue: 'Cherchez un échec forçant ou un sacrifice qui prive le Roi adverse de son dernier défenseur.',
      takeaway: 'Dans un mat en 2, le premier coup réduit les réponses adverses pour rendre le second imparable.',
    },
    mateIn3: {
      label: 'Mat en 3',
      shortDesc: 'Forcer l’échec et mat en trois coups',
      clue: 'Calculez les échecs forcés coup par coup sans laisser le moindre temps de répit au Roi adverse.',
      takeaway: 'Coordonnez au moins deux pièces attaquantes pour enfermer le Roi dans un réseau de mat.',
    },
    backRankMate: {
      label: 'Mat du couloir',
      shortDesc: 'Mater un Roi coincé sur la dernière rangée',
      clue: 'Le Roi adverse est bloqué derrière ses propres pions ! Une Tour ou une Dame peut-elle envahir la 8e/1re rangée ?',
      takeaway: 'Sans case d’aération ("luft"), un Roi sur la dernière rangée est vulnérable aux invasions et déviations.',
    },
    smotheredMate: {
      label: 'Mat étouffé',
      shortDesc: 'Mat du Cavalier contre un Roi enfermé',
      clue: 'Le Roi adverse est entouré par ses propres pièces ! Un échec de Cavalier ne peut pas être intercepté.',
      takeaway: 'Seul le Cavalier saute par-dessus les obstacles : enfermez le Roi adverse avec ses propres défenseurs.',
    },
    mate: {
      label: 'Tous les mats',
      shortDesc: 'Toute combinaison de mat forcé',
      clue: 'Comptez les cases de fuite du Roi adverse et coordonnez vos pièces vers un réseau de mat.',
      takeaway: 'Les schémas de mat se répètent : visualisez les cases contrôlées autour du Roi avant de compter le matériel.',
    },
    fork: {
      label: 'Fourchette',
      shortDesc: 'Attaquer deux cibles ou plus simultanément',
      clue: 'Repérez deux pièces adverses (ou le Roi et une pièce non protégée) attaquables d’un seul bond !',
      takeaway: 'Les pièces non défendues et un Roi exposé offrent des cibles idéales pour les fourchettes de Cavalier ou Dame.',
    },
    pin: {
      label: 'Clouage',
      shortDesc: 'Immobiliser une pièce devant une cible plus précieuse',
      clue: 'Une pièce adverse est alignée devant son Roi ou sa Dame : clouez-la ou attaquez-la une fois de plus !',
      takeaway: 'Une pièce clouée ne peut pas bouger et défend mal : accumulez la pression sur elle.',
    },
    skewer: {
      label: 'Enfilade',
      shortDesc: 'Forcer une pièce majeure à fuir pour gagner celle derrière',
      clue: 'Alignez Fou, Tour ou Dame sur le Roi ou la Dame adverse pour capturer la pièce cachée derrière !',
      takeaway: 'L’enfilade est un clouage inversé : attaquez d’abord la pièce la plus précieuse.',
    },
    discoveredAttack: {
      label: 'Attaque à la découverte',
      shortDesc: 'Démasquer une attaque en déplaçant une pièce',
      clue: 'Une de vos pièces à longue portée est masquée : bougez la pièce devant en créant une menace directe !',
      takeaway: 'L’attaque à la découverte frappe deux cibles en même temps et déborde la défense adverse.',
    },
    doubleCheck: {
      label: 'Échec double',
      shortDesc: 'Donner échec avec deux pièces simultanément',
      clue: 'Déclenchez un échec à la découverte où la pièce déplacée donne AUSSI échec ! Le Roi doit fuir.',
      takeaway: 'Contre un échec double, impossible de parer ou capturer : le Roi adverse est obligé de bouger.',
    },
    hangingPiece: {
      label: 'Pièce en prise',
      shortDesc: 'Capturer une pièce non défendue',
      clue: 'Comptez attaquants et défenseurs : l’adversaire a laissé une pièce sans protection suffisante !',
      takeaway: 'À chaque coup, demandez-vous quelle pièce adverse vient de perdre sa protection.',
    },
    sacrifice: {
      label: 'Sacrifice',
      shortDesc: 'Céder du matériel pour mater ou gagner décisivement',
      clue: 'N’hésitez pas à sacrifier ! Un coup audacieux détruit l’abri du Roi ou gagne davantage au coup suivant.',
      takeaway: 'Un sacrifice tactique échange du matériel contre du temps, des lignes ouvertes ou un défenseur clé.',
    },
    deflection: {
      label: 'Déviation',
      shortDesc: 'Éloigner un défenseur surchargé de sa tâche',
      clue: 'Une pièce adverse protège une case vitale. Forcez-la à quitter son poste par un échec ou une prise !',
      takeaway: 'Lorsqu’un défenseur a deux missions à la fois, attaquez-le pour provoquer une surcharge.',
    },
    attraction: {
      label: 'Attraction',
      shortDesc: 'Attirer le Roi ou une pièce sur une case fatale',
      clue: 'Attirez le Roi ou la Dame adverse sur une case exposée où une fourchette ou un mat l’attend !',
      takeaway: 'Le sacrifice d’attraction place une pièce adverse exactement sur la case géométrique perdante.',
    },
    promotion: {
      label: 'Promotion',
      shortDesc: 'Promouvoir un pion passé de façon décisive',
      clue: 'Votre pion passé proche de la promotion vaut une Dame ! Écartez le dernier bloqueur.',
      takeaway: 'Un pion passé avancé paralyse la défense adverse : combinez sa poussée avec une menace tactique.',
    },
    underPromotion: {
      label: 'Sous-promotion',
      shortDesc: 'Promouvoir en Cavalier, Tour ou Fou pour mater ou fourchetter',
      clue: 'Ne choisissez pas la Dame par réflexe ! Vérifiez si une promotion en Cavalier donne échec ou fourchette.',
      takeaway: 'La sous-promotion en Cavalier crée des fourchettes royales ou évite le pat là où la Dame échoue.',
    },
    trappedPiece: {
      label: 'Pièce enfermée',
      shortDesc: 'Couper toutes les cases de fuite d’une pièce',
      clue: 'Une pièce adverse n’a plus de case sûre pour reculer : attaquez-la immédiatement pour la cueillir !',
      takeaway: 'Surveillez les pièces adverses manquant d’espace : fermer leur dernière sortie gagne du matériel.',
    },
    intermezzo: {
      label: 'Coup intermédiaire',
      shortDesc: 'Insérer un coup forçant inattendu avant de reprendre',
      clue: 'Avant la reprise "évidente", pouvez-vous glisser un échec ou une menace intermédiaire (Zwischenzug) ?',
      takeaway: 'Ne reprenez jamais automatiquement : cherchez toujours un échec intermédiaire qui améliore votre gain.',
    },
    xRayAttack: {
      label: 'Rayons X',
      shortDesc: 'Attaquer ou défendre à travers une pièce adverse',
      clue: 'Regardez *à travers* la pièce adverse sur la colonne ou diagonale : vos pièces lourdes se soutiennent à distance !',
      takeaway: 'Tours, Fous et Dames projettent leur force même à travers une pièce interposée.',
    },
    quietMove: {
      label: 'Coup tranquille',
      shortDesc: 'Gagner par un coup calme sans échec ni prise',
      clue: 'Pas besoin d’échec immédiat : cherchez un coup calme qui prépare une menace de mat imparable !',
      takeaway: 'Les coups tranquilles après un sacrifice sont redoutables car ils coupent toute défense en silence.',
    },
    opening: {
      label: 'Ouverture',
      shortDesc: 'Pièges tactiques en début de partie',
      clue: 'Punissez le retard de développement ! Visez f7/f2, le Roi non roqué ou une pièce mineure instable.',
      takeaway: 'Dans l’ouverture, un Roi resté au centre attire les sacrifices et attaques doubles.',
    },
    middlegame: {
      label: 'Milieu de jeu',
      shortDesc: 'Coordination de pièces et attaques sur le Roi',
      clue: 'Coordonnez vos pièces actives ! Cherchez échecs, prises et défenseurs surchargés.',
      takeaway: 'En milieu de jeu dynamique, l’initiative et l’activité priment sur le matériel passif.',
    },
    endgame: {
      label: 'Finale',
      shortDesc: 'Calcul précis avec matériel réduit',
      clue: 'En finale, chaque temps compte : cherchez enfilades, fourchettes, activité du Roi et courses de pions !',
      takeaway: 'Avec moins de pièces sur l’échiquier, les pièces isolées manquent de protection.',
    },
    oneMove: {
      label: 'Un seul coup',
      shortDesc: 'Frappe tactique décisive en un coup',
      clue: 'Un coup décisif immédiat est disponible : passez en revue tous les échecs et pièces non protégées !',
      takeaway: 'Une vision tactique instantanée évite les gaffes et punit celles de l’adversaire.',
    },
  },
  ar: {
    mateIn1: {
      label: 'كش مات في نقلة',
      shortDesc: 'حسم المباراة بكش مات في نقلة واحدة',
      clue: 'افحص كل نقلات الكش! الملك الخصم بلا مفر إذا ضربت المربع الصحيح الآن.',
      takeaway: 'ابحث دائماً عن نقلات الكش المباشرة أولاً؛ مربع واحد غير محمي حول الملك ينهي الدور فوراً.',
    },
    mateIn2: {
      label: 'كش مات في نقلتين',
      shortDesc: 'إجبار الخصم على كش مات خلال نقلتين',
      clue: 'ابحث عن كش إجباري أو تضحية تجرّد ملك الخصم من آخر مدافع أو مربع هروب.',
      takeaway: 'في مات النقلتين، النقلة الأولى تُضيّق خيارات الملك لتصبح النقلة الثانية حاسمة بلا دفاع.',
    },
    mateIn3: {
      label: 'كش مات في 3 نقلات',
      shortDesc: 'سلسلة كش مات إجبارية في ثلاث نقلات',
      clue: 'احسب النقلات الإجبارية خطوة بخطوة ولا تمنح ملك الخصم أي فرصة لالتقاط الأنفاس.',
      takeaway: 'شبكات المات المتعددة تنجح بتعاون قطعتين أو أكثر لمحاصرة الملك بدلاً من مطاردته بقطعة واحدة.',
    },
    backRankMate: {
      label: 'مات الصف الأخير',
      shortDesc: 'كش مات لملك محاصر خلف بيادقه في الصف الأخير',
      clue: 'لاحظ أن ملك الخصم محبوس خلف بيادقه في الصف الأخير! هل يمكن لرخك أو وزيرك اقتحام الصف؟',
      takeaway: 'الملك الذي يفتقر لمنفذ هروب خلف بيادقه يكون عرضة لاقتحام الرخ أو الوزير وتشتيت المدافعين.',
    },
    smotheredMate: {
      label: 'مات الخنق',
      shortDesc: 'كش مات بالحصان ضد ملك محاط بقطعه',
      clue: 'ملك الخصم مخنوق بقطعه الخاصة! كش الحصان (غالباً بعد تضحية بالوزير) لا يمكن اعتراضه.',
      takeaway: 'الحصان وحده يقفز فوق الجدران الدفاعية؛ استغل تكدس قطع الخصم حول ملكه لحسم الدور.',
    },
    mate: {
      label: 'جميع أنماط المات',
      shortDesc: 'تركيبات متنوعة لإجبار الملك على كش مات',
      clue: 'راقب مربعات هروب الملك الخصم ونسّق قطعك لإحكام شبكة المات.',
      takeaway: 'أنماط الكش مات تتكرر باستمرار؛ درّب عينك على رؤية المربعات المحيطة بالملك قبل حساب الماديات.',
    },
    fork: {
      label: 'شوكة (هجوم مزدوج)',
      shortDesc: 'مهاجمة قطعتين أو أكثر في آنٍ واحد',
      clue: 'ابحث عن قطعتين ثمينتين للخصم (أو الملك وقطعة غير محمية) يمكن تهديدهما بنقلة واحدة!',
      takeaway: 'القطع غير المحمية مع ملك مكشوف تشكّل هدفاً مثالياً لشوكة الحصان أو الوزير أو البيدق.',
    },
    pin: {
      label: 'ربط (تثبيت)',
      shortDesc: 'تثبيت قطعة تحمي هدفاً أعلى قيمة خلفها',
      clue: 'هناك قطعة للخصم مصطفة أمام ملكه أو وزيره؛ ثبّتها أو زد الضغط عليها بقطعة إضافية!',
      takeaway: 'القطعة المربوطة مشلولة الحركة وضعيفة في الدفاع؛ كدّس المهاجمين عليها لكسبها.',
    },
    skewer: {
      label: 'سيخ (خطاف)',
      shortDesc: 'إجبار قطعة ثمينة على التحرك لكسب ما وراءها',
      clue: 'وجّه الفيل أو الرخ أو الوزير نحو ملك الخصم أو وزيره لتلتقط القطعة المختبئة خلفه بعد هروبه!',
      takeaway: 'السيخ عكس الربط: هاجم القطعة الأعلى قيمة أولاً لتجبرها على إخلاء الخط.',
    },
    discoveredAttack: {
      label: 'هجوم بالكشف',
      shortDesc: 'كشف خط هجوم قوي بتحريك القطعة الحاجبة',
      clue: 'لديك قطعة بعيدة المدى كامنة خلف إحدى قطعك! حرّك القطعة الأمامية بتهديد مباشر لتكشف الهجوم.',
      takeaway: 'الهجوم بالكشف يضرب هدفين في وقت واحد ويربك دفاع الخصم تماماً.',
    },
    doubleCheck: {
      label: 'كش مزدوج',
      shortDesc: 'توجيه كش بقطعتين في نفس اللحظة',
      clue: 'أطلق كشاً بالكشف بحيث تعطي القطعة المتحركة كشاً أيضاً! أمام الكش المزدوج يُجبر الملك على التحرك.',
      takeaway: 'الكش المزدوج أقوى سلاح تكتيكي: لا يمكن أسر القطعتين ولا سد الخطين، فلابد للملك أن يهرب.',
    },
    hangingPiece: {
      label: 'قطعة معلّقة (بلا حماية)',
      shortDesc: 'التقاط قطعة تركها الخصم دون دفاع كافٍ',
      clue: 'احسب عدد المهاجمين مقابل المدافعين؛ لقد ترك الخصم قطعة سائبة أو ضعيفة الحماية!',
      takeaway: 'قبل كل نقلة اسأل نفسك: ما القطعة أو المربع الذي تركته نقلة خصمي الأخيرة بلا حماية؟',
    },
    sacrifice: {
      label: 'تضحية',
      shortDesc: 'التخلي عن مادة مقابل كش مات أو مكسب حاسم',
      clue: 'لا تخشَ التضحية! ضربة جريئة تحطّم دفاع الملك أو تستعيد المادة مضاعفة في النقلات التالية.',
      takeaway: 'التضحية التكتيكية الناجحة تشتري الوقت والخطوط المفتوحة أو تزيل المدافع الأهم عن ملك الخصم.',
    },
    deflection: {
      label: 'تشتيت المدافع',
      shortDesc: 'إبعاد قطعة مدافعة مثقلة بالمهام عن واجبها',
      clue: 'قطعة واحدة للخصم تحرس مربعاً حيوياً؛ أجبرها على مغادرة موقعها بكش أو تهديد لا يمكن تجاهله!',
      takeaway: 'عندما تتحمل قطعة واحدة مهمتين دفاعيتين معاً، هاجمها لإرهاقها وتشتيتها.',
    },
    attraction: {
      label: 'استدراج',
      shortDesc: 'استدراج ملك الخصم أو قطعته إلى مربع قاتل',
      clue: 'استدرج ملك الخصم أو وزيره إلى مربع مكشوف حيث تنتظره شوكة أو كش مات!',
      takeaway: 'تضحية الاستدراج تسحب القطعة الثمينة إلى المربع الهندسي الأسوأ لها على الرقعة.',
    },
    promotion: {
      label: 'ترقية البيدق',
      shortDesc: 'دفع أو ترقية بيدق سالك لحسم الموقف',
      clue: 'بيدقك المتقدم على بُعد خطوة من الترقية! أزل القطعة الحاجزة أو شتّتها لإيصاله للصف الأخير.',
      takeaway: 'البيدق السالك المتقدم يقيّد قطع الخصم؛ ادمج تهديد الترقية مع الضربات التكتيكية.',
    },
    underPromotion: {
      label: 'ترقية فرعية ذكية',
      shortDesc: 'الترقية إلى حصان أو رخ أو فيل لتحقيق مات أو شوكة',
      clue: 'تريّث قبل اختيار الوزير! تحقق مما إذا كانت الترقية إلى حصان تعطي شوكة/كشاً حاسماً، أو الرخ يمنع التعادل.',
      takeaway: 'لا ترقِّ إلى وزير بشكل آلي دائماً؛ الترقية إلى حصان قد تصنع شوكة ملكية يعجز عنها الوزير.',
    },
    trappedPiece: {
      label: 'محاصرة قطعة',
      shortDesc: 'إغلاق جميع منافذ الهروب أمام قطعة للخصم',
      clue: 'قطعة للخصم تورطت في مساحة ضيقة بلا مخرج آمن؛ هاجمها الآن لاصطيادها!',
      takeaway: 'راقب دائماً قطع الخصم محدودة الحركة؛ إغلاق ملاذها الأخير يكسبك مادة صافية.',
    },
    intermezzo: {
      label: 'نقلة بينية (زوالتشنزوغ)',
      shortDesc: 'إدراج نقلة إجبارية مفاجئة قبل الاسترداد المعتاد',
      clue: 'قبل الأخذ التلقائي، هل يمكنك إدراج كش أو تهديد بيني قوي يغيّر المعادلة لصالحك؟',
      takeaway: 'لا تسترد القطع آلياً؛ ابحث دائماً عن النقلة البينية الإجبارية التي تضاعف مكسبك.',
    },
    xRayAttack: {
      label: 'هجوم الأشعة السينية (X-Ray)',
      shortDesc: 'الهجوم أو الدفاع عبر قطعة معترضة',
      clue: 'انظر *عبر* قطعة الخصم الواقفة على العمود أو الوتر؛ قطعك الثقيلة تساند بعضها من خلالها!',
      takeaway: 'الأرخاخ والفيلة والوزراء يمارسون تأثيرهم التكتيكي حتى عبر القطع الفاصلة على نفس الخط.',
    },
    quietMove: {
      label: 'نقلة هادئة قاتلة',
      shortDesc: 'الحسم بنقلة هادئة دون كش أو أسر مباشر',
      clue: 'ليس كل فوز يحتاج كشاً فورياً؛ ابحث عن نقلة هادئة تُعدّ تهديداً بالمات لا دفاع له!',
      takeaway: 'النقلات الهادئة بعد التضحية من أعمق أسلحة الشطرنج لأنها تغلق كل أبواب النجاة بصمت.',
    },
    opening: {
      label: 'الافتتاح',
      shortDesc: 'فخاخ وضربات تكتيكية مبكرة في الافتتاح',
      clue: 'عاقب تأخر الانتشار! استهدف مربعات f7/f2 الضعيفة أو الملك غير المبيّت.',
      takeaway: 'بقاء الملك في الوسط خلال الافتتاح يجعله عرضة للتضحيات السريعة والهجمات المزدوجة.',
    },
    middlegame: {
      label: 'وسط الدور',
      shortDesc: 'تنسيق القطع والهجوم على الملك في قلب المعركة',
      clue: 'نسّق قطعك النشيطة! ابحث عن نقلات الكش والأسر والمدافعين المثقلين بالمهام.',
      takeaway: 'في مواقف وسط الدور الحادة، نشاط القطع والمبادرة أهم من التفوق المادي السلبي.',
    },
    endgame: {
      label: 'النهايات',
      shortDesc: 'حسابات دقيقة بعدد قطع أقل',
      clue: 'في النهايات كل نقلة بحساب؛ ابحث عن الشوكة والسيخ ونشاط الملك وسباق البيادق!',
      takeaway: 'مع قلة القطع تقل الحماية المتبادلة، مما يجعل الشوكات والأسياخ حاسمة.',
    },
    oneMove: {
      label: 'حسم في نقلة',
      shortDesc: 'ضربة تكتيكية خاطفة من نقلة واحدة',
      clue: 'هناك ضربة حاسمة مباشرة في نقلة واحدة الآن؛ افحص كل كش وكل قطعة غير محمية!',
      takeaway: 'اليقظة التكتيكية السريعة تمنع الهفوات وتستثمر أخطاء الخصم فوراً.',
    },
  },
};

export interface UiDictionary {
  appName: string;
  appTagline: string;
  coachName: string;
  coachBadge: string;
  lobbyNav: string;
  ratedNav: string;
  themesNav: string;
  mistakesNav: string;
  heroPitch: string;
  playRatedCta: string;
  continueRatedCta: string;
  pickThemesCta: string;
  androidApkCta: string;
  tacticalRating: string;
  statsBtn: string;
  nextMilestone: string;
  streakLabel: string;
  bestLabel: string;
  accuracyLabel: string;
  todayGoalLabel: string;
  chooseModeHeading: string;
  verifiedPuzzlesCount: (puzzles: string, shards: number) => string;
  ratedArenaTitle: string;
  ratedArenaDesc: string;
  startRatedRun: string;
  themesArenaTitle: string;
  themesArenaDesc: string;
  openFilterLab: string;
  motifsCountBadge: string;
  mistakesArenaTitle: string;
  mistakesArenaDescDefault: string;
  mistakesArenaFocus: (theme: string, acc: number) => string;
  toReviewBadge: (n: number) => string;
  allClearBadge: string;
  drillMissedCta: string;
  viewQueueCta: string;
  quickDrillsHeading: string;
  allThemesLink: string;
  boardFooterLabel: (board: string) => string;
  backupHistoryBtn: string;
  whiteToMove: string;
  blackToMove: string;
  yourTurnWhite: string;
  yourTurnBlack: string;
  settingUpTitle: string;
  watchOpponentMove: string;
  opponentPlayed: (san: string) => string;
  opponentReplied: (san: string) => string;
  goodMoveTitle: (san: string) => string;
  keepGoingDetail: string;
  altMateFollowup: string;
  checkmateSolvedTitle: string;
  brilliantSolvedTitle: string;
  solvedFirstTry: string;
  solvedWithHint: string;
  solvedAfterRetry: string;
  foundAltMate: (san: string) => string;
  wrongMoveTitle: (san: string) => string;
  hintBtn: string;
  showMoveBtn: string;
  retryBtn: string;
  solutionBtn: string;
  analyzeBtn: string;
  nextPuzzleBtn: string;
  skipNextBtn: string;
  resumeBtn: string;
  solutionMovesHeading: string;
  analysisLineHeading: string;
  coachLessonHeading: string;
  settingsTitle: string;
  languageLabel: string;
  boardThemeHeading: string;
  pieceThemeHeading: string;
  soundLabel: string;
  soundDesc: string;
  autoAdvanceLabel: string;
  autoAdvanceDesc: string;
  showObjectiveLabel: string;
  showObjectiveDesc: string;
  showCoordsLabel: string;
  showCoordsDesc: string;
  pieceNames: Record<'p' | 'n' | 'b' | 'r' | 'q' | 'k', string>;
  ranks: [string, string, string, string, string, string, string];
}

export const UI_STRINGS: Record<AppLanguage, UiDictionary> = {
  en: {
    appName: 'Barkok Chess',
    appTagline: 'Puzzles & Coach',
    coachName: 'Coach Barkok',
    coachBadge: 'Barkok Tactical Coach',
    lobbyNav: 'Lobby',
    ratedNav: 'Rated',
    themesNav: 'Themes',
    mistakesNav: 'Mistakes',
    heroPitch:
      'Master real-game chess tactics with Coach Barkok — 12,201 Stockfish-verified puzzles, step-by-step tactical explanations, and zero clutter.',
    playRatedCta: 'Play Rated Puzzles',
    continueRatedCta: 'Enter Rated Arena',
    pickThemesCta: 'Pick Themes',
    androidApkCta: 'Android App',
    tacticalRating: 'Tactical Rating',
    statsBtn: 'Stats',
    nextMilestone: 'Next rank',
    streakLabel: 'Streak',
    bestLabel: 'Best',
    accuracyLabel: 'Accuracy',
    todayGoalLabel: 'Today',
    chooseModeHeading: 'Choose Training Mode',
    verifiedPuzzlesCount: (p, s) => `${p} Stockfish-verified puzzles · ${s} shards`,
    ratedArenaTitle: 'Rated Adaptive',
    ratedArenaDesc:
      'Dynamic difficulty matched to your live Elo rating with Coach Barkok explanations on every puzzle.',
    startRatedRun: 'Start Rated Run',
    themesArenaTitle: 'Themes & Rating Lab',
    themesArenaDesc:
      'Isolate forks, pins, sacrifices, smothered mates, or underpromotions across custom Elo bands.',
    openFilterLab: 'Open Filter Lab',
    motifsCountBadge: '25 Motifs',
    mistakesArenaTitle: 'Mistake Review',
    mistakesArenaDescDefault:
      'Every missed puzzle lands here so Barkok can drill it with you until the pattern clicks.',
    mistakesArenaFocus: (theme, acc) => `Biggest gain right now: ${theme} (${acc}% accuracy).`,
    toReviewBadge: (n) => `${n} to review`,
    allClearBadge: 'All clear',
    drillMissedCta: 'Drill Missed Puzzles',
    viewQueueCta: 'View Review Queue',
    quickDrillsHeading: 'Quick-Launch Drills',
    allThemesLink: 'All 25 themes →',
    boardFooterLabel: (b) => `${b} Board & Pieces`,
    backupHistoryBtn: 'Backup & History',
    whiteToMove: 'White to move',
    blackToMove: 'Black to move',
    yourTurnWhite: 'Your turn — White to move',
    yourTurnBlack: 'Your turn — Black to move',
    settingUpTitle: 'Barkok is setting the board…',
    watchOpponentMove: 'Watch the opponent’s blunder closely',
    opponentPlayed: (san) => `Opponent played ${san} — spot why it’s a mistake!`,
    opponentReplied: (san) => `Opponent replied ${san} — finish the combination!`,
    goodMoveTitle: (san) => `Great move (${san})!`,
    keepGoingDetail: 'Keep calculating — find the follow-up strike',
    altMateFollowup: 'Alternate forced mate found — finish it off!',
    checkmateSolvedTitle: 'Checkmate! Puzzle mastered',
    brilliantSolvedTitle: 'Brilliant! Tactic solved',
    solvedFirstTry: 'Solved cleanly on the first attempt!',
    solvedWithHint: 'Solved with Barkok’s piece clue',
    solvedAfterRetry: 'Completed after retry — saved in Mistake Review',
    foundAltMate: (san) => `Found alternate checkmate (${san})!`,
    wrongMoveTitle: (san) => `Wait — ${san} misses the best line`,
    hintBtn: 'Coach Hint',
    showMoveBtn: 'Explain Move',
    retryBtn: 'Retry',
    solutionBtn: 'Teach Me',
    analyzeBtn: 'Analyze',
    nextPuzzleBtn: 'Next Puzzle',
    skipNextBtn: 'Skip / Next',
    resumeBtn: 'Resume →',
    solutionMovesHeading: 'Solution Moves',
    analysisLineHeading: 'Analysis Sandbox',
    coachLessonHeading: 'Barkok’s Tactical Breakdown',
    settingsTitle: 'Board, Pieces & Language',
    languageLabel: 'Language',
    boardThemeHeading: 'Board Palette',
    pieceThemeHeading: 'Chess Piece Style (Live Preview)',
    soundLabel: 'Sound effects',
    soundDesc: 'Synthesized wood-tap move, check, and victory tones',
    autoAdvanceLabel: 'Auto-advance on solve',
    autoAdvanceDesc: 'Automatically load the next puzzle shortly after solving',
    showObjectiveLabel: 'Show tactical objective',
    showObjectiveDesc: 'Show cues like "Checkmate in 2" vs "Find the best move"',
    showCoordsLabel: 'Show board coordinates',
    showCoordsDesc: 'Display file (a–h) and rank (1–8) labels on the board',
    pieceNames: {
      p: 'Pawn',
      n: 'Knight',
      b: 'Bishop',
      r: 'Rook',
      q: 'Queen',
      k: 'King',
    },
    ranks: [
      'Apprentice',
      'Club Challenger',
      'Tactical Striker',
      'Sharp Tactician',
      'Candidate Master',
      'Master Vision',
      'Grandmaster Eye',
    ],
  },
  fr: {
    appName: 'Barkok Échecs',
    appTagline: 'Tactiques & Coach',
    coachName: 'Coach Barkok',
    coachBadge: 'Coach Tactique Barkok',
    lobbyNav: 'Accueil',
    ratedNav: 'Classé',
    themesNav: 'Thèmes',
    mistakesNav: 'Erreurs',
    heroPitch:
      'Maîtrisez la tactique aux échecs avec Coach Barkok — 12 201 problèmes vérifiés par Stockfish, explications pas à pas et zéro distraction.',
    playRatedCta: 'Jouer en Classé',
    continueRatedCta: 'Reprendre l’Arène',
    pickThemesCta: 'Choisir un Thème',
    androidApkCta: 'App Android',
    tacticalRating: 'Classement Elo',
    statsBtn: 'Stats',
    nextMilestone: 'Prochain rang',
    streakLabel: 'Série',
    bestLabel: 'Record',
    accuracyLabel: 'Précision',
    todayGoalLabel: 'Aujourd’hui',
    chooseModeHeading: 'Modes d’Entraînement',
    verifiedPuzzlesCount: (p, s) => `${p} problèmes vérifiés · ${s} fragments`,
    ratedArenaTitle: 'Classé Adaptatif',
    ratedArenaDesc:
      'Difficulté adaptée à votre Elo en direct avec les leçons tactiques de Coach Barkok après chaque coup.',
    startRatedRun: 'Lancer une Série',
    themesArenaTitle: 'Labo Thèmes & Elo',
    themesArenaDesc:
      'Ciblez fourchettes, clouages, sacrifices, mats étouffés ou sous-promotions sur mesure.',
    openFilterLab: 'Ouvrir les Filtres',
    motifsCountBadge: '25 Thèmes',
    mistakesArenaTitle: 'Révision des Erreurs',
    mistakesArenaDescDefault:
      'Chaque problème manqué est conservé ici pour que Barkok vous aide à le maîtriser.',
    mistakesArenaFocus: (theme, acc) => `Priorité conseillée : ${theme} (${acc}% de réussite).`,
    toReviewBadge: (n) => `${n} à revoir`,
    allClearBadge: 'Tout maîtrisé',
    drillMissedCta: 'Réviser mes Erreurs',
    viewQueueCta: 'Voir la Liste',
    quickDrillsHeading: 'Entraînements Rapides',
    allThemesLink: 'Les 25 thèmes →',
    boardFooterLabel: (b) => `Échiquier ${b} & Pièces`,
    backupHistoryBtn: 'Sauvegarde & Stats',
    whiteToMove: 'Trait aux Blancs',
    blackToMove: 'Trait aux Noirs',
    yourTurnWhite: 'À vous — Trait aux Blancs',
    yourTurnBlack: 'À vous — Trait aux Noirs',
    settingUpTitle: 'Barkok prépare l’échiquier…',
    watchOpponentMove: 'Observez bien la dernière erreur adverse',
    opponentPlayed: (san) => `L’adversaire a joué ${san} — trouvez la réfutation !`,
    opponentReplied: (san) => `Réponse adverse : ${san} — concluez la combinaison !`,
    goodMoveTitle: (san) => `Excellent coup (${san}) !`,
    keepGoingDetail: 'Continuez le calcul — trouvez la suite décisive',
    altMateFollowup: 'Mat forcé alternatif trouvé — achevez l’attaque !',
    checkmateSolvedTitle: 'Échec et mat ! Problème maîtrisé',
    brilliantSolvedTitle: 'Brillant ! Tactique résolue',
    solvedFirstTry: 'Résolu sans faute dès le premier essai !',
    solvedWithHint: 'Résolu avec l’indice de Coach Barkok',
    solvedAfterRetry: 'Réussi après essai — ajouté à la révision',
    foundAltMate: (san) => `Mat alternatif trouvé (${san}) !`,
    wrongMoveTitle: (san) => `Attention — ${san} laisse échapper le gain`,
    hintBtn: 'Indice',
    showMoveBtn: 'Expliquer',
    retryBtn: 'Rejouer',
    solutionBtn: 'Comprendre',
    analyzeBtn: 'Analyser',
    nextPuzzleBtn: 'Suivant',
    skipNextBtn: 'Passer',
    resumeBtn: 'Reprendre →',
    solutionMovesHeading: 'Coups de la Solution',
    analysisLineHeading: 'Analyse Libre',
    coachLessonHeading: 'La Leçon de Coach Barkok',
    settingsTitle: 'Échiquier, Pièces & Langue',
    languageLabel: 'Langue',
    boardThemeHeading: 'Couleur de l’Échiquier',
    pieceThemeHeading: 'Style des Pièces (Aperçu Visuel)',
    soundLabel: 'Effets sonores',
    soundDesc: 'Sons synthétisés de déplacement, d’échec et de réussite',
    autoAdvanceLabel: 'Problème suivant automatique',
    autoAdvanceDesc: 'Passer automatiquement au suivant après réussite',
    showObjectiveLabel: 'Afficher l’objectif tactique',
    showObjectiveDesc: 'Indiquer « Mat en 2 » ou « Trouvez le meilleur coup »',
    showCoordsLabel: 'Coordonnées de l’échiquier',
    showCoordsDesc: 'Afficher les colonnes (a–h) et rangées (1–8)',
    pieceNames: {
      p: 'Pion',
      n: 'Cavalier',
      b: 'Fou',
      r: 'Tour',
      q: 'Dame',
      k: 'Roi',
    },
    ranks: [
      'Apprenti',
      'Challenger de Club',
      'Attaquant Tactique',
      'Tacticien Aiguisé',
      'Candidat Maître',
      'Vision de Maître',
      'Œil de Grand Maître',
    ],
  },
  ar: {
    appName: 'شطرنج برقوق',
    appTagline: 'ألغاز ومدرب تكتيكي',
    coachName: 'المدرب برقوق',
    coachBadge: 'برقوق — مدرب الشطرنج',
    lobbyNav: 'الرئيسية',
    ratedNav: 'مصنّف',
    themesNav: 'الأنماط',
    mistakesNav: 'الأخطاء',
    heroPitch:
      'طوّر حساباتك التكتيكية مع المدرب برقوق — 12,201 لغزاً حقيقياً مفحوصاً بمحرك Stockfish مع شرح تعليمي داخل كل لغز.',
    playRatedCta: 'ابدأ اللعب المصنّف',
    continueRatedCta: 'متابعة التدريب المصنّف',
    pickThemesCta: 'اختر نمطاً تكتيكياً',
    androidApkCta: 'تطبيق أندرويد',
    tacticalRating: 'التصنيف التكتيكي',
    statsBtn: 'إحصائياتي',
    nextMilestone: 'الرتبة القادمة',
    streakLabel: 'السلسلة',
    bestLabel: 'الأفضل',
    accuracyLabel: 'الدقة',
    todayGoalLabel: 'هدف اليوم',
    chooseModeHeading: 'اختر وضع التدريب',
    verifiedPuzzlesCount: (p, s) => `${p} لغز موثّق · ${s} حزمة`,
    ratedArenaTitle: 'التدريب المصنّف الذكي',
    ratedArenaDesc:
      'ألغاز تتكيّف تلقائياً مع مستواك مع شرح المدرب برقوق للفكرة التكتيكية في كل موقف.',
    startRatedRun: 'ابدأ جولة مصنّفة',
    themesArenaTitle: 'مختبر الأنماط والتصنيف',
    themesArenaDesc:
      'تدرّب بتركيز على الشوكة، الربط، التضحيات، مات الخنق أو الترقية الفرعية حسب المستوى.',
    openFilterLab: 'افتح مختبر الفلترة',
    motifsCountBadge: '25 نمطاً',
    mistakesArenaTitle: 'مراجعة الأخطاء',
    mistakesArenaDescDefault:
      'كل لغز تخطئ فيه يُحفظ هنا ليشرحه لك برقوق وتعيده حتى تتقن النمط تماماً.',
    mistakesArenaFocus: (theme, acc) => `أفضل فرصة للتطور الآن: ${theme} (دقة ${acc}%).`,
    toReviewBadge: (n) => `${n} للمراجعة`,
    allClearBadge: 'لا أخطاء معلّقة',
    drillMissedCta: 'راجع ألغازي الفائتة',
    viewQueueCta: 'عرض قائمة المراجعة',
    quickDrillsHeading: 'تدريبات سريعة بلمسة واحدة',
    allThemesLink: 'كل الأنماط (25) ←',
    boardFooterLabel: (b) => `رقعة ${b} والقطع`,
    backupHistoryBtn: 'النسخ الاحتياطي والسجل',
    whiteToMove: 'النقلة للأبيض',
    blackToMove: 'النقلة للأسود',
    yourTurnWhite: 'دورك الآن — الأبيض يلعب',
    yourTurnBlack: 'دورك الآن — الأسود يلعب',
    settingUpTitle: 'برقوق يجهّز الرقعة…',
    watchOpponentMove: 'راقب نقلة الخصم الأخيرة واكتشف الثغرة',
    opponentPlayed: (san) => `لعب الخصم ${san} — استغل خطأه التكتيكي!`,
    opponentReplied: (san) => `ردّ الخصم بـ ${san} — أكمل الضربة الحاسمة!`,
    goodMoveTitle: (san) => `نقلة رائعة (${san})!`,
    keepGoingDetail: 'واصل الحساب — اعثر على النقلة المكملة',
    altMateFollowup: 'وجدتَ طريق مات إجباري بديل — أحكم القبضة!',
    checkmateSolvedTitle: 'كش مات! أحسنت الحل',
    brilliantSolvedTitle: 'إبداع تكتيكي! تم حل اللغز',
    solvedFirstTry: 'حل نظيف ومتقن من المحاولة الأولى!',
    solvedWithHint: 'تم الحل بمساعدة تلميح المدرب برقوق',
    solvedAfterRetry: 'اكتمل بعد المحاولة — أُضيف لقائمة المراجعة لتثبيته',
    foundAltMate: (san) => `وجدتَ كش مات بديل وصحيح (${san})!`,
    wrongMoveTitle: (san) => `تمهّل — النقلة ${san} تفوّت الفوز الأفضل`,
    hintBtn: 'تلميح برقوق',
    showMoveBtn: 'اشرح النقلة',
    retryBtn: 'إعادة',
    solutionBtn: 'علّمني الحل',
    analyzeBtn: 'تحليل حر',
    nextPuzzleBtn: 'اللغز التالي',
    skipNextBtn: 'تخطي / التالي',
    resumeBtn: 'متابعة الحل ←',
    solutionMovesHeading: 'نقلات الحل',
    analysisLineHeading: 'مساحة التحليل الحر',
    coachLessonHeading: 'درس برقوق التكتيكي',
    settingsTitle: 'الرقعة والقطع واللغة',
    languageLabel: 'اللغة',
    boardThemeHeading: 'ألوان الرقعة',
    pieceThemeHeading: 'شكل قطع الشطرنج (معاينة مباشرة)',
    soundLabel: 'المؤثرات الصوتية',
    soundDesc: 'أصوات هادئة لحركة القطع والكش والفوز',
    autoAdvanceLabel: 'الانتقال التلقائي بعد الحل',
    autoAdvanceDesc: 'تحميل اللغز التالي تلقائياً بعد إتمام الحل',
    showObjectiveLabel: 'إظهار هدف اللغز',
    showObjectiveDesc: 'عرض تلميحات الهدف مثل «كش مات في نقلتين»',
    showCoordsLabel: 'إظهار إحداثيات الرقعة',
    showCoordsDesc: 'عرض أحرف الأعمدة (a–h) وأرقام الصفوف (1–8)',
    pieceNames: {
      p: 'البيدق',
      n: 'الحصان',
      b: 'الفيل',
      r: 'الرخ',
      q: 'الوزير',
      k: 'الملك',
    },
    ranks: [
      'مبتدئ طموح',
      'متحدي النادي',
      'مهاجم تكتيكي',
      'تكتيكي بارع',
      'مرشح أستاذ',
      'رؤية أستاذ',
      'عين الأستاذ الكبير',
    ],
  },
};

export function getLocalizedMotif(themeId: string, lang: AppLanguage = 'en'): MotifTeaching {
  const dict = MOTIF_TEACHINGS[lang] || MOTIF_TEACHINGS.en;
  if (dict[themeId]) return dict[themeId];
  const fallbackEn = MOTIF_TEACHINGS.en[themeId];
  if (fallbackEn) return fallbackEn;
  const humanized = themeId
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([a-zA-Z])(\d)/g, '$1 $2')
    .replace(/^./, (s) => s.toUpperCase());
  return {
    label: humanized,
    shortDesc: humanized,
    clue:
      lang === 'ar'
        ? 'افحص كل نقلات الكش والأسر والتهديدات المباشرة في الموقف.'
        : lang === 'fr'
          ? 'Examinez tous les échecs, prises et menaces directes.'
          : 'Scan checks, captures, and forcing threats carefully.',
    takeaway:
      lang === 'ar'
        ? 'احسب دائماً النقلات الإجبارية وردود الخصم الأقوى قبل تحريك القطعة.'
        : lang === 'fr'
          ? 'Calculez toujours les coups forçants avant de jouer.'
          : 'Always calculate forcing checks, captures, and threats first.',
  };
}
