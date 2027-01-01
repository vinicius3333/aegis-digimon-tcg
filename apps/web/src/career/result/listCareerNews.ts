import type { CareerFoe, CareerRegion } from "@aegis/shared/career/CareerRegion";
import { careerAreas } from "@aegis/shared/career/careerAreas";
import { CareerService } from "@aegis/shared/career/CareerService";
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

type Params = {
  foe: CareerFoe;
  region: CareerRegion;
  victories: readonly string[];
  completedJourney?: boolean;
  locale: Locale;
  t: Translate;
};

export function listCareerNews({ foe, region, victories, locale, t, completedJourney }: Params): CareerNews[] {
  const earlier = victories.filter((foeId) => foeId !== foe.id);
  const services = Object.values(CareerService).flatMap(({ value: service }): CareerNews[] => {
    const icon = serviceIcons[service];
    const isNew =
      !isCareerServiceOpen({ service, victories: earlier }) &&
      isCareerServiceOpen({ service, victories: [...earlier, foe.id] });
    return isNew && icon ? [{ icon, label: t(careerServices[service].labelKey) }] : [];
  });
  const regions = foe.boss
    ? careerAreas
        .filter(({ requires, name }) => requires === region.id && name !== region.name)
        .map(({ name }): CareerNews => ({ icon: "map", label: name }))
    : [];
  const sets = careerAreas
    .filter((area) => (area.requiresCompleteJourney ? completedJourney : foe.boss && area.id === region.id))
    .map((area) => formatCareerSets({ region: area, locale }))
    .filter(Boolean)
    .map((label): CareerNews => ({ icon: "shop", label }));
  return [...services, ...regions, ...sets];
}
