import { CareerCardCost } from "@aegis/shared/career/CareerCardCost";
import { careerCardRarities } from "@/career/boosters/careerCardRarities";
import { careerRarityColors } from "@/career/boosters/careerRarityColors";

export function getCareerRarityColor(rarity: string | undefined): string {
  return careerRarityColors[careerCardRarities.find((value) => value === rarity) ?? CareerCardCost.COMMON.value];
}
