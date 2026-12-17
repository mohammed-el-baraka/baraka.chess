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
    this.san,
    this.fen,
    this.kingSquareInCheck,
  });

  final bool legal;
  final bool correct;
  final bool isAlternateMate;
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
  final initial = positionFromFen(puzzle.fen);
  // Lichess convention: FEN is before opponent's setup move (moves[0]).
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

MoveValidationResult validatePlayerMove({
  required String currentFen,
  required NormalMove candidateMove,
  required String expectedUci,
}) {
  final pos = positionFromFen(currentFen);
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
  final isAlternateMate = !exactMatch && isCheckmate;

  return MoveValidationResult(
    legal: true,
    correct: exactMatch || isAlternateMate,
    isAlternateMate: isAlternateMate,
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
