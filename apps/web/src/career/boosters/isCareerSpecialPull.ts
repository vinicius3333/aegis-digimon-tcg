import { CareerCardCost } from "@aegis/shared/career/CareerCardCost";
import type { CareerPull } from "@/career/boosters/CareerPull";
import { getCareerPullRank } from "@/career/boosters/getCareerPullRank";

type Params = Partial<Pick<CareerPull, "rarity" | "isAlternate">>;

export function isCareerSpecialPull(pull: Params): boolean {
  return getCareerPullRank(pull) >= getCareerPullRank({ rarity: CareerCardCost.SUPER_RARE.value });
}
