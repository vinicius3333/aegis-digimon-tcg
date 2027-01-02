import type { CareerFoe } from "@aegis/shared/career/CareerRegion";
import type { Translate } from "@/i18n/translationTypes";

type Params = { foe: CareerFoe; t: Translate };

export function getCareerRuleText({ foe, t }: Params): string | undefined {
  const { name, openingLevel, security } = foe;
  if (openingLevel && security) {
    return t("career.fight.ruleBoth", { name, level: openingLevel, count: security });
  }
  if (openingLevel) {
    return t("career.fight.ruleOpening", { name, level: openingLevel });
  }
  return security ? t("career.fight.ruleSecurity", { name, count: security }) : undefined;
}
