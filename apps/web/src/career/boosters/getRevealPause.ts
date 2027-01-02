import { CareerCardCost } from "@aegis/shared/career/CareerCardCost";
import { getCareerPullRank } from "@/career/boosters/getCareerPullRank";
import { cardSuspense } from "@/packOpening/scene/cardSuspense";

const COMMON_MS = 700;
const RARE_MS = 1300;
const SPECIAL_MS = cardSuspense.holdSeconds * 1000 + 1900;

type Params = { rarity: string | undefined; isSpecial: boolean; isBatch: boolean };

export function getRevealPause({ rarity, isSpecial, isBatch }: Params): number | undefined {
  if (isSpecial) {
    return isBatch ? SPECIAL_MS : undefined;
  }
  return getCareerPullRank({ rarity }) < getCareerPullRank({ rarity: CareerCardCost.RARE.value }) ? COMMON_MS : RARE_MS;
}
