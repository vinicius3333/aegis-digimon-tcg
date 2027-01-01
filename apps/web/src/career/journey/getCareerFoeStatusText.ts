import type { CareerFoe } from "@aegis/shared/career/CareerRegion";
import { careerRegions } from "@aegis/shared/career/careerRegions";
import { countRivalsBeforeBoss } from "@aegis/shared/career/countRivalsBeforeBoss";
import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import { isCareerRegionOpen } from "@aegis/shared/career/isCareerRegionOpen";
import { getCareerRivalLockText } from "@/career/getCareerRivalLockText";
import { TrailStopState } from "@/career/journey/trail/TrailStopState";
import type { Translate } from "@/i18n/translationTypes";

type Params = {
  foe: CareerFoe;
  state: TrailStopState;
  victories: readonly string[];
  goals: readonly string[];
  t: Translate;
};

export function getCareerFoeStatusText({ foe, state, victories, goals, t }: Params): string {
  if (state === TrailStopState.BEATEN.value) {
    return goals.includes(foe.id) ? t("career.foe.goalDone") : t("career.foe.goalOpen");
  }
  if (state !== TrailStopState.LOCKED.value) {
    return t("career.foe.open");
  }
  const region = findCareerFoe(foe.id)?.region;
  if (region && isCareerRegionOpen({ region, victories })) {
    return t("career.fight.bossLocked", { count: countRivalsBeforeBoss({ region, victories }) });
  }
  const required = careerRegions.find((entry) => entry.id === region?.requires);
  return getCareerRivalLockText({ region, t }) ?? t("career.region.locked", { region: required?.name ?? "" });
}
