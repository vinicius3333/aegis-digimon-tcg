type Params = { seasonId: number; results: number };

const BETA_SEASON_ID = 1;
const BETA_SEASON_K_FACTOR = 32;
const PLACEMENT_RESULTS = 20;
const PLACEMENT_K_FACTOR = 48;
const SETTLED_K_FACTOR = 24;

export function getRankedKFactor({ seasonId, results }: Params): number {
  if (seasonId === BETA_SEASON_ID) {
    return BETA_SEASON_K_FACTOR;
  }
  return results < PLACEMENT_RESULTS ? PLACEMENT_K_FACTOR : SETTLED_K_FACTOR;
}
