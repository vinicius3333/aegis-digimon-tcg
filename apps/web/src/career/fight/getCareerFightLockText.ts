import { CareerFoeAccess } from "@aegis/shared/career/CareerFoeAccess";
import { canPlayCareerFoe } from "@aegis/shared/career/canPlayCareerFoe";
import type { CareerRegion } from "@aegis/shared/career/CareerRegion";
import { careerRegions } from "@aegis/shared/career/careerRegions";
import { countRivalsBeforeBoss } from "@aegis/shared/career/countRivalsBeforeBoss";
import { getCareerRivalLockText } from "@/career/getCareerRivalLockText";
import type { Translate } from "@/i18n/translationTypes";

type Params = { access: CareerFoeAccess; region: CareerRegion; victories: readonly string[]; t: Translate };

export function getCareerFightLockText({ access, region, victories, t }: Params): string | undefined {
  if (canPlayCareerFoe(access)) {
    return undefined;
  }
  if (access === CareerFoeAccess.BOSS_LOCKED.value) {
    return t("career.fight.bossLocked", { count: countRivalsBeforeBoss({ region, victories }) });
  }
  const required = careerRegions.find((entry) => entry.id === region.requires);
  return getCareerRivalLockText({ region, t }) ?? t("career.fight.regionLocked", { region: required?.name ?? "" });
}
