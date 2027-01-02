import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { CareerService } from "@aegis/shared/career/CareerService";
import { countArenaWinsToRegion } from "@aegis/shared/career/countArenaWinsToRegion";
import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import type { Translate } from "@/i18n/translationTypes";

type Params = { profile: Pick<CareerProfile, "victories" | "arenaWins">; t: Translate };

export function getLabLockText({ profile, t }: Params): string | undefined {
  const keeper = findCareerFoe(CareerService.LAB.foeId);
  return (
    keeper &&
    t("career.card.labLocked", {
      name: keeper.foe.name,
      wins: countArenaWinsToRegion({ ...profile, region: keeper.region }),
    })
  );
}
