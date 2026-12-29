import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import { getCareerStageNumber } from "@/career/getCareerStageNumber";
import type { CareerKeptService } from "@/career/shell/CareerKeptService";
import type { Translate } from "@/i18n/translationTypes";

type Params = { service: CareerKeptService; title: string; t: Translate };

export function getCareerLockText({ service, title, t }: Params): string {
  const keeper = findCareerFoe(service.foeId);
  return keeper
    ? t("career.service.lockedAt", { service: title, name: keeper.foe.name, stage: getCareerStageNumber(keeper) })
    : title;
}
