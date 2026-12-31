import { RankedTier } from "#shared/ranked/RankedTier";

type Params = { seasonId?: number };
type SeasonTier = { value: RankedTier; minimum: number };

const BETA_SEASON_ID = 1;
const BETA_SEASON_MINIMUMS: Readonly<Partial<Record<RankedTier, number>>> = {
  gold: 1200,
  platinum: 1400,
  diamond: 1600,
};

export function getRankedSeasonTiers({ seasonId }: Params): SeasonTier[] {
  return Object.values(RankedTier).map(({ value, minimum }) => ({
    value,
    minimum: seasonId === BETA_SEASON_ID ? (BETA_SEASON_MINIMUMS[value] ?? minimum) : minimum,
  }));
}
