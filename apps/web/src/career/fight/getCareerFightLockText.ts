import { CareerFoeAccess } from "@aegis/shared/career/CareerFoeAccess";
import type { CareerRegion } from "@aegis/shared/career/CareerRegion";
import { careerRegions } from "@aegis/shared/career/careerRegions";
import { CareerService } from "@aegis/shared/career/CareerService";
import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import { getCareerRivalLockText } from "@/career/getCareerRivalLockText";
import type { Translate } from "@/i18n/translationTypes";

type Params = { access: CareerFoeAccess; region: CareerRegion; t: Translate };

export function getCareerFightLockText({ access, region, t }: Params): string | undefined {
  switch (access) {
    case CareerFoeAccess.OPEN.value:
    case CareerFoeAccess.REMATCH.value:
      return undefined;
    case CareerFoeAccess.ARENA_LOCKED.value:
      return t("career.fight.arenaLocked", { name: findCareerFoe(CareerService.ARENA.foeId)?.foe.name ?? "" });
    case CareerFoeAccess.BOSS_LOCKED.value:
      return t("career.fight.bossLocked", { region: region.name });
    case CareerFoeAccess.REGION_LOCKED.value: {
      const required = careerRegions.find((entry) => entry.id === region.requires);
      return getCareerRivalLockText({ region, t }) ?? t("career.fight.regionLocked", { region: required?.name ?? "" });
    }
  }
}
