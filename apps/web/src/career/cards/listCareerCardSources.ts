import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { getCareerCraftableCards } from "@aegis/shared/career/getCareerCraftableCards";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import { CareerCardCost } from "@aegis/shared/career/CareerCardCost";
import { CareerShopStarter } from "@aegis/shared/career/CareerShopStarter";
import { careerAreas } from "@aegis/shared/career/careerAreas";
import { careerStartingProducts } from "@aegis/shared/career/careerStartingProducts";
import { isCareerProductReady } from "@aegis/shared/career/isCareerProductReady";
import { findBoosterProduct } from "@aegis/shared/packOpening/findBoosterProduct";
import { listCareerUnlocks } from "@aegis/shared/career/listCareerUnlocks";
import { getCareerProductName } from "@/career/getCareerProductName";
import type { Translate } from "@/i18n/translationTypes";

type Params = { cardId: string; t: Translate; profile: CareerProfile };

export function listCareerCardSources({ cardId, t, profile }: Params): string[] {
  const boosters = [...careerStartingProducts, ...careerAreas.flatMap((region) => region.opens)]
    .filter((productId) => isCareerProductReady({ productId }))
    .filter((productId) => findBoosterProduct(productId)?.printings.some((printing) => printing.cardId === cardId))
    .map((productId) => t("career.card.fromBooster", { set: getCareerProductName(productId) }));
  const starters = Object.values(CareerShopStarter)
    .filter((starter) => [...starter.main, ...starter.eggs].some(([id]) => id === cardId))
    .map((starter) => t("career.card.fromStarter", { set: `ST-${starter.productId.slice(2)}` }));
  const sources = [...boosters, ...starters];
  const card = getCardDefinition(cardId);
  if (
    card?.set === "P" ||
    card?.rarity === CareerCardCost.PROMO.value ||
    (sources.length === 0 &&
      getCareerCraftableCards({ victories: listCareerUnlocks(profile), starters: profile.starters }).has(cardId))
  ) {
    sources.push(t("career.home.lab"));
  }
  return sources.length > 0 ? sources : [t("career.card.fromPrize")];
}
