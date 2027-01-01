type Params = { rating: number; opponentRating: number; score: 0 | 0.5 | 1; kFactor: number };

export function calculateElo({ rating, opponentRating, score, kFactor }: Params): number {
  const expected = 1 / (1 + 10 ** ((opponentRating - rating) / 400));
  return Math.max(0, Math.round(rating + kFactor * (score - expected)));
}
