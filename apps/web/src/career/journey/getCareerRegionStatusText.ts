import { getCareerOpenProducts } from "@aegis/shared/career/getCareerOpenProducts";
import type { CareerRegion } from "@aegis/shared/career/CareerRegion";
import { careerRegions } from "@aegis/shared/career/careerRegions";
import { countRivalsBeforeBoss } from "@aegis/shared/career/countRivalsBeforeBoss";
import { isCareerRegionCleared } from "@aegis/shared/career/isCareerRegionCleared";
import { isCareerRegionOpen } from "@aegis/shared/career/isCareerRegionOpen";
import { formatCareerSets } from "@/career/formatCareerSets";
import type { Locale } from "@/i18n/locales";
import type { Translate } from "@/i18n/translationTypes";

type Params = { region: CareerRegion; victories: readonly string[]; locale: Locale; t: Translate };

export function getCareerRegionStatusText({ region, victories, locale, t }: Params): string {
  if (isCareerRegionCleared({ region, victories })) {
    const products = getCareerOpenProducts({ victories });
    const opens = region.opens.filter((product) => products.includes(product));
    const sets = formatCareerSets({ region: { ...region, opens }, locale });
    return t("career.region.done", { sets });
  }
  const sets = formatCareerSets({ region, locale });
  const opens = t("career.region.opens", { sets });
  if (!isCareerRegionOpen({ region, victories })) {
    const required = careerRegions.find((entry) => entry.id === region.requires);
    return `${t("career.region.locked", { region: required?.name ?? "" })} ${opens}`;
  }
  const won = region.foes.filter((foe) => victories.includes(foe.id)).length;
  if (won === 0) {
    return `${t("career.region.fresh", { count: region.foes.length })} ${opens}`;
  }
  const [boss, ...laterBosses] = region.foes.filter((foe) => foe.boss && !victories.includes(foe.id));
  if (boss && laterBosses.length === 0 && countRivalsBeforeBoss({ region, victories }) === 0) {
    return `${t("career.region.bossLeft", { name: boss.name })} ${opens}`;
  }
  return `${t("career.region.progress", { won, total: region.foes.length })} ${opens}`;
}
