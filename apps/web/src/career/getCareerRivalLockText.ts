import { careerBackDimension } from "@aegis/shared/career/careerBackDimension";
import type { CareerRegion } from "@aegis/shared/career/CareerRegion";
import type { Translate } from "@/i18n/translationTypes";

type Params = { region: CareerRegion | undefined; t: Translate };

export function getCareerRivalLockText({ region, t }: Params): string | undefined {
  const rival = careerBackDimension.find(({ id }) => id === region?.requires)?.foes[0];
  return rival && t("career.fight.rivalLocked", { name: rival.name });
}
