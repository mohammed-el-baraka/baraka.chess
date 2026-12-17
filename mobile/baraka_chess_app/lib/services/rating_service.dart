import 'dart:math' as math;

class RatingUpdate {
  const RatingUpdate({
    required this.newRating,
    required this.newRd,
    required this.delta,
  });

  final int newRating;
  final int newRd;
  final int delta;
}

const int _minRating = 400;
const int _maxRating = 3200;
const int _minRd = 65;
const int _maxRd = 220;

RatingUpdate calculateRatingUpdate({
  required int userRating,
  required int userRd,
  required int puzzleRating,
  required bool solved,
}) {
  final expectedScore =
      1.0 / (1.0 + math.pow(10.0, (puzzleRating - userRating) / 400.0));
  final actualScore = solved ? 1.0 : 0.0;

  final clampedRd = userRd.clamp(_minRd, _maxRd);
  final kFactor = 18.0 + (clampedRd / _maxRd) * 36.0;

  var rawDelta = (kFactor * (actualScore - expectedScore)).round();
  if (solved && rawDelta < 1) rawDelta = 1;
  if (!solved && rawDelta > -1) rawDelta = -1;

  final newRating = (userRating + rawDelta).clamp(_minRating, _maxRating);
  final actualDelta = newRating - userRating;
  final newRd = math.max(_minRd, (clampedRd * 0.94).round());

  return RatingUpdate(
    newRating: newRating,
    newRd: newRd,
    delta: actualDelta,
  );
}
