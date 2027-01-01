import { getRankedSeasonTiers } from "@aegis/shared/ranked/getRankedSeasonTiers";

type Params = { rating: number; seasonId?: number };

export function getNextRankedTier({ rating, seasonId }: Params) {
  return getRankedSeasonTiers({ seasonId }).find((tier) => tier.minimum > rating) ?? null;
}
