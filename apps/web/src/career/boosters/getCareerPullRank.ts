import { careerCardRarities } from "@/career/boosters/careerCardRarities";
import type { CareerPull } from "@/career/boosters/CareerPull";

type Params = Partial<Pick<CareerPull, "rarity" | "isAlternate">>;

export function getCareerPullRank({ rarity, isAlternate }: Params): number {
  const rank = careerCardRarities.findIndex((value) => value === rarity);
  return isAlternate ? rank + careerCardRarities.length : rank;
}
