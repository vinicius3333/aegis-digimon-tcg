import { CareerFoeAccess } from "#shared/career/CareerFoeAccess";
import { countRivalsBeforeBoss } from "#shared/career/countRivalsBeforeBoss";
import { findCareerFoe } from "#shared/career/findCareerFoe";
import { isCareerRegionOpen } from "#shared/career/isCareerRegionOpen";

type Params = { foeId: string; victories: readonly string[] };

export function getCareerFoeAccess({ foeId, victories }: Params): CareerFoeAccess {
  const found = findCareerFoe(foeId);
  if (!found || !isCareerRegionOpen({ region: found.region, victories })) {
    return CareerFoeAccess.REGION_LOCKED.value;
  }
  if (victories.includes(foeId)) {
    return CareerFoeAccess.REMATCH.value;
  }
  if (found.foe.boss && countRivalsBeforeBoss({ region: found.region, victories }) > 0) {
    return CareerFoeAccess.BOSS_LOCKED.value;
  }
  return CareerFoeAccess.OPEN.value;
}
