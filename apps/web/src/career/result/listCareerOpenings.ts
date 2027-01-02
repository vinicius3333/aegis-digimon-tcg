import { careerAreas } from "@aegis/shared/career/careerAreas";
import { CareerService } from "@aegis/shared/career/CareerService";
import { isCareerContentOpen } from "@aegis/shared/career/isCareerContentOpen";
import { isCareerServiceOpen } from "@aegis/shared/career/isCareerServiceOpen";
import { careerServices } from "@/career/careerServices";
import { formatCareerSets } from "@/career/formatCareerSets";
import type { CareerNews } from "@/career/result/CareerNews";
import type { HudIconName } from "@/career/shell/HudIconName";
import type { Locale } from "@/i18n/locales";
import type { Translate } from "@/i18n/translationTypes";

const serviceIcons: Partial<Record<CareerService, HudIconName>> = {
  [CareerService.MISSIONS.value]: "missions",
  [CareerService.LAB.value]: "lab",
};

type Params = { before: readonly string[]; after: readonly string[]; locale: Locale; t: Translate };

export function listCareerOpenings({ before, after, locale, t }: Params): CareerNews[] {
  const services = Object.values(CareerService).flatMap(({ value: service }): CareerNews[] => {
    const icon = serviceIcons[service];
    const isNew =
      !isCareerServiceOpen({ service, victories: before }) && isCareerServiceOpen({ service, victories: after });
    return isNew && icon ? [{ icon, label: t(careerServices[service].labelKey) }] : [];
  });
  const sets = careerAreas
    .filter((region) => !isCareerContentOpen({ region, victories: before }))
    .filter((region) => isCareerContentOpen({ region, victories: after }))
    .map((region) => formatCareerSets({ region, locale }))
    .filter(Boolean)
    .map((label): CareerNews => ({ icon: "shop", label }));
  return [...services, ...sets];
}
