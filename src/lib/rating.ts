export interface RatingUpdate {
  newRating: number;
  newRd: number;
  delta: number;
}

const MIN_RATING = 400;
const MAX_RATING = 3200;
const MIN_RD = 65;
const MAX_RD = 220;

/**
 * Glicko-inspired Elo update for chess tactics training.
 * Higher ratingDeviation yields faster initial calibration; as the user plays
 * more puzzles, ratingDeviation settles smoothly toward 65.
 */
export function calculateRatingUpdate(
  userRating: number,
  userRd: number,
  puzzleRating: number,
  solved: boolean,
): RatingUpdate {
  const expectedScore = 1 / (1 + Math.pow(10, (puzzleRating - userRating) / 400));
  const actualScore = solved ? 1 : 0;

  // Dynamic K-factor scaled by current RD (ranges roughly from 22 to 54)
  const clampedRd = Math.max(MIN_RD, Math.min(MAX_RD, userRd));
  const kFactor = 18 + (clampedRd / MAX_RD) * 36;

  let rawDelta = Math.round(kFactor * (actualScore - expectedScore));
  // Always give at least +1 on solve or -1 on fail so progress feels responsive
  if (solved && rawDelta < 1) rawDelta = 1;
  if (!solved && rawDelta > -1) rawDelta = -1;

  const newRating = Math.max(MIN_RATING, Math.min(MAX_RATING, userRating + rawDelta));
  const actualDelta = newRating - userRating;
  const newRd = Math.max(MIN_RD, Math.round(clampedRd * 0.94));

  return {
    newRating,
    newRd,
    delta: actualDelta,
  };
}
