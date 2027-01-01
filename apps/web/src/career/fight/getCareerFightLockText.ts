import { CareerFoeAccess } from "@aegis/shared/career/CareerFoeAccess";
import { canPlayCareerFoe } from "@aegis/shared/career/canPlayCareerFoe";
import type { CareerRegion } from "@aegis/shared/career/CareerRegion";
import { careerRegions } from "@aegis/shared/career/careerRegions";
import { getCareerRivalLockText } from "@/career/getCareerRivalLockText";
import type { Translate } from "@/i18n/translationTypes";

type Params = { access: CareerFoeAccess; region: CareerRegion; t: Translate };

export function getCareerFightLockText({ access, region, t }: Params): string | undefined {
  if (canPlayCareerFoe(access)) {
    return undefined;
  }
  if (access === CareerFoeAccess.BOSS_LOCKED.value) {
    return t("career.fight.bossLocked", { region: region.name });
  }
  const required = careerRegions.find((entry) => entry.id === region.requires);
  return getCareerRivalLockText({ region, t }) ?? t("career.fight.regionLocked", { region: required?.name ?? "" });
}
