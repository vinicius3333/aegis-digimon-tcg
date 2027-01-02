import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { countArenaWinsToRegion } from "@aegis/shared/career/countArenaWinsToRegion";
import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import { getCareerStageNumber } from "@/career/getCareerStageNumber";
import type { CareerKeptService } from "@/career/shell/CareerKeptService";
import type { Translate } from "@/i18n/translationTypes";

type Params = {
  service: CareerKeptService;
  title: string;
  profile: Pick<CareerProfile, "victories" | "arenaWins">;
  t: Translate;
};

export function getCareerLockText({ service, title, profile, t }: Params): string {
  const keeper = findCareerFoe(service.foeId);
  return keeper
    ? t("career.service.lockedAt", {
        service: title,
        name: keeper.foe.name,
        stage: getCareerStageNumber(keeper),
        wins: countArenaWinsToRegion({ ...profile, region: keeper.region }),
      })
    : title;
}
