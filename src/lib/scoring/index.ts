/** Base points for a finished match tip (90' + stoppage). */
export function scorePrediction(
  predictedHome: number,
  predictedAway: number,
  actualHome: number,
  actualAway: number,
): number {
  if (predictedHome === actualHome && predictedAway === actualAway) {
    return 4;
  }

  const predictedDiff = predictedHome - predictedAway;
  const actualDiff = actualHome - actualAway;

  if (predictedDiff === actualDiff) {
    return 3;
  }

  const predictedWinner =
    predictedHome === predictedAway
      ? 0
      : predictedHome > predictedAway
        ? 1
        : -1;
  const actualWinner =
    actualHome === actualAway ? 0 : actualHome > actualAway ? 1 : -1;

  if (predictedWinner === actualWinner) {
    return 2;
  }

  return 0;
}

/** Booster: ceil(points × 1.5) */
export function applyBooster(points: number): number {
  if (points <= 0) return 0;
  return Math.ceil(points * 1.5);
}
