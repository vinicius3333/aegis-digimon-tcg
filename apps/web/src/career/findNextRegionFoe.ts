import { canPlayCareerFoe } from "@aegis/shared/career/canPlayCareerFoe";
import type { CareerFoe, CareerRegion } from "@aegis/shared/career/CareerRegion";
import { getCareerFoeAccess } from "@aegis/shared/career/getCareerFoeAccess";

type Params = { region: CareerRegion; victories: readonly string[] };

export function findNextRegionFoe({ region, victories }: Params): CareerFoe | undefined {
  const unbeaten = region.foes.filter((foe) => !victories.includes(foe.id));
  return (
    unbeaten.find((foe) => foe.boss && canPlayCareerFoe(getCareerFoeAccess({ foeId: foe.id, victories }))) ??
    unbeaten[0]
  );
}
