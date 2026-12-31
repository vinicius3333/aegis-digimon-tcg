import { getRankedSeasonTiers } from "@aegis/shared/ranked/getRankedSeasonTiers";
import type { RankedTier } from "@aegis/shared/ranked/RankedTier";

type Params = { tier: RankedTier; seasonId?: number };

export function getRankedTierFloor({ tier, seasonId }: Params) {
  return getRankedSeasonTiers({ seasonId }).find((entry) => entry.value === tier)?.minimum ?? 0;
}
