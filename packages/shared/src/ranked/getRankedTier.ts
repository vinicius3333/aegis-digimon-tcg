import { getRankedSeasonTiers } from "#shared/ranked/getRankedSeasonTiers";
import { RankedTier } from "#shared/ranked/RankedTier";

type Params = { rating: number; seasonId: number };

export function getRankedTier({ rating, seasonId }: Params): RankedTier {
  return (
    getRankedSeasonTiers({ seasonId })
      .reverse()
      .find((tier) => rating >= tier.minimum)?.value ?? RankedTier.BRONZE.value
  );
}
