import { CareerCardCost } from "@aegis/shared/career/CareerCardCost";

export const careerRarityColors: Readonly<Record<CareerCardCost, string>> = {
  [CareerCardCost.COMMON.value]: "#77879c",
  [CareerCardCost.UNCOMMON.value]: "#12805a",
  [CareerCardCost.RARE.value]: "#4a7bf0",
  [CareerCardCost.PROMO.value]: "#1f9db8",
  [CareerCardCost.SUPER_RARE.value]: "#e92c44",
  [CareerCardCost.ULTRA_RARE.value]: "#f2801c",
  [CareerCardCost.SECRET_RARE.value]: "#e0a81a",
};
