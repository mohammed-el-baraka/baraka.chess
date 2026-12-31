import 'package:chessground/chessground.dart';
import 'package:dartchess/dartchess.dart';
import '../models/puzzle.dart';

class MoveValidationResult {
  const MoveValidationResult({
    required this.legal,
    required this.correct,
    required this.isAlternateMate,
    required this.isCapture,
    required this.isCheck,
    required this.isCheckmate,
    required this.isPromotion,
    required this.uci,
    this.alternateContinuation,
    this.san,
    this.fen,
    this.kingSquareInCheck,
  });

  final bool legal;
  final bool correct;
  final bool isAlternateMate;
  final (String, String)? alternateContinuation;
  final bool isCapture;
  final bool isCheck;
  final bool isCheckmate;
  final bool isPromotion;
  final String uci;
  final String? san;
  final String? fen;
  final Square? kingSquareInCheck;
}

Chess positionFromFen(String fen) {
  return Chess.fromSetup(Setup.parseFen(fen));
}

Side playerSideFromPuzzle(Puzzle puzzle) {
  // Fast O(1) active color parse from FEN without building full Chess position:
  // Lichess convention: FEN is before opponent's setup move (moves[0]).
  final spaceIdx = puzzle.fen.indexOf(' ');
  if (spaceIdx > 0 && spaceIdx + 1 < puzzle.fen.length) {
    final turnChar = puzzle.fen[spaceIdx + 1];
    if (turnChar == 'w') return Side.black;
    if (turnChar == 'b') return Side.white;
  }
  final initial = positionFromFen(puzzle.fen);
  return initial.turn == Side.white ? Side.black : Side.white;
}

ValidMoves legalMovesForFen(String fen) {
  final pos = positionFromFen(fen);
  return makeLegalMoves(pos);
}

Square? kingInCheckSquare(Position pos) {
  if (!pos.isCheck) return null;
  return pos.board.kingOf(pos.turn);
}

NormalMove? parseUciMove(String uci) {
  final move = Move.parse(uci);
  return move is NormalMove ? move : null;
}

List<PlyNode> computeSolutionTimeline(Puzzle puzzle) {
  Position pos = positionFromFen(puzzle.fen);
  final nodes = <PlyNode>[
    PlyNode(
      ply: 0,
      fen: pos.fen,
      isCheck: pos.isCheck,
      isCheckmate: pos.isCheckmate,
      kingSquareInCheck: kingInCheckSquare(pos),
    ),
  ];

  for (var i = 0; i < puzzle.moves.length; i++) {
    final uci = puzzle.moves[i];
    final move = parseUciMove(uci);
    if (move == null || !pos.isLegal(move)) break;
    final isCapture = pos.board.pieceAt(move.to) != null ||
        (pos.board.roleAt(move.from) == Role.pawn && move.from.file != move.to.file);
    final (nextPos, san) = pos.makeSan(move);
    pos = nextPos;
    nodes.add(
      PlyNode(
        ply: i + 1,
        fen: pos.fen,
        uci: uci,
        san: san,
        move: move,
        isCheck: pos.isCheck,
        isCheckmate: pos.isCheckmate,
        isCapture: isCapture,
        kingSquareInCheck: kingInCheckSquare(pos),
      ),
    );
  }

  return nodes;
}

Iterable<NormalMove> _allLegalNormalMoves(Position pos) sync* {
  final legalMap = pos.legalMoves;
  final isPawnPromoRank = pos.turn == Side.white ? Rank.eighth : Rank.first;
  for (final entry in legalMap.entries) {
    final from = entry.key;
    final isPawn = pos.board.roleAt(from) == Role.pawn;
    for (final to in entry.value.squares) {
      if (isPawn && to.rank == isPawnPromoRank) {
        yield NormalMove(from: from, to: to, promotion: Role.queen);
        yield NormalMove(from: from, to: to, promotion: Role.knight);
        yield NormalMove(from: from, to: to, promotion: Role.rook);
        yield NormalMove(from: from, to: to, promotion: Role.bishop);
      } else {
        yield NormalMove(from: from, to: to);
      }
    }
  }
}

/// Checks if `attacker` can force checkmate in 1 move against EVERY legal
/// defender reply from `pos` (where it is currently the defender's turn).
(String, String)? _proveForcedMateInOneAfterReply(Position pos, Side attacker) {
  if (pos.turn == attacker || pos.isGameOver) return null;

  final defenderMoves = _allLegalNormalMoves(pos).toList(growable: false);
  if (defenderMoves.isEmpty) return null;

  String? chosenReply;
  String? chosenMate;
  var fewestMates = 999999;

  for (final defMove in defenderMoves) {
    final afterDef = pos.playUnchecked(defMove);
    if (afterDef.isStalemate || afterDef.isInsufficientMaterial) {
      return null;
    }

    var mateOptions = 0;
    String? firstMateUci;
    for (final attMove in _allLegalNormalMoves(afterDef)) {
      final afterAtt = afterDef.playUnchecked(attMove);
      if (afterAtt.isCheckmate) {
        mateOptions++;
        firstMateUci ??= attMove.uci;
      }
    }

    if (mateOptions == 0) {
      return null;
    }
    if (mateOptions < fewestMates) {
      fewestMates = mateOptions;
      chosenReply = defMove.uci;
      chosenMate = firstMateUci;
    }
  }

  if (chosenReply != null && chosenMate != null) {
    return (chosenReply, chosenMate);
  }
  return null;
}

MoveValidationResult validatePlayerMove({
  required String currentFen,
  required NormalMove candidateMove,
  required String expectedUci,
  bool allowAlternateMateIn2 = false,
}) {
  final pos = positionFromFen(currentFen);
  final attackerSide = pos.turn;
  final uci = candidateMove.uci;

  if (!pos.isLegal(candidateMove)) {
    return MoveValidationResult(
      legal: false,
      correct: false,
      isAlternateMate: false,
      isCapture: false,
      isCheck: false,
      isCheckmate: false,
      isPromotion: false,
      uci: uci,
    );
  }

  final isCapture = pos.board.pieceAt(candidateMove.to) != null ||
      (pos.board.roleAt(candidateMove.from) == Role.pawn &&
          candidateMove.from.file != candidateMove.to.file);
  final (nextPos, san) = pos.makeSan(candidateMove);
  final exactMatch = uci == expectedUci;
  final isCheckmate = nextPos.isCheckmate;
  var isAlternateMate = !exactMatch && isCheckmate;
  (String, String)? alternateContinuation;

  if (!exactMatch && !isCheckmate && allowAlternateMateIn2) {
    final forced = _proveForcedMateInOneAfterReply(nextPos, attackerSide);
    if (forced != null) {
      isAlternateMate = true;
      alternateContinuation = forced;
    }
  }

  return MoveValidationResult(
    legal: true,
    correct: exactMatch || isAlternateMate,
    isAlternateMate: isAlternateMate,
    alternateContinuation: alternateContinuation,
    isCapture: isCapture,
    isCheck: nextPos.isCheck,
    isCheckmate: isCheckmate,
    isPromotion: candidateMove.promotion != null,
    uci: uci,
    san: san,
    fen: nextPos.fen,
    kingSquareInCheck: kingInCheckSquare(nextPos),
  );
}

String lichessAnalysisUrl(String fen, Side orientation) {
  final encoded = fen.trim().replaceAll(RegExp(r'\s+'), '_');
  return 'https://lichess.org/analysis/$encoded?color=${orientation.name}';
}
