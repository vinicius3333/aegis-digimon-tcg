import { CareerFoeAccess } from "#shared/career/CareerFoeAccess";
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
  const rivals = found.region.foes.filter((foe) => foe.id !== foeId);
  if (found.foe.boss && rivals.some((foe) => !victories.includes(foe.id))) {
    return CareerFoeAccess.BOSS_LOCKED.value;
  }
  return CareerFoeAccess.OPEN.value;
}
