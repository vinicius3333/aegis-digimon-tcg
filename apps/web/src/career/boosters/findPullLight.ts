import { CareerCardCost } from "@aegis/shared/career/CareerCardCost";
import type { PackCard } from "@aegis/shared/packOpening/PackCard";
import { getCareerRarityColor } from "@/career/boosters/getCareerRarityColor";
import { isCareerAlternateArt } from "@/career/boosters/isCareerAlternateArt";
import { isCareerSpecialPull } from "@/career/boosters/isCareerSpecialPull";
import type { StageLight } from "@/packOpening/scene/StageLight";

type Params = { card: PackCard | undefined; productId: string };

export function findPullLight({ card, productId }: Params): StageLight | undefined {
  if (!card) {
    return undefined;
  }
  const { rarity } = card;
  const isAlternate = isCareerAlternateArt({ card, productId });
  if (!isCareerSpecialPull({ rarity, isAlternate })) {
    return undefined;
  }
  return {
    color: getCareerRarityColor(rarity),
    isPrismatic: isAlternate || rarity === CareerCardCost.SECRET_RARE.value,
  };
}
