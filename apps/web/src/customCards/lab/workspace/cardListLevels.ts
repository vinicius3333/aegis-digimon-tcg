import { customCardLimits } from "@aegis/shared/customCards/customCardLimits";

const { digiEggLevel, digimonLevelMax } = customCardLimits;

export const cardListLevels = Array.from(
  { length: digimonLevelMax - digiEggLevel + 1 },
  (_, index) => digiEggLevel + index,
);
