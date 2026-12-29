import type { CareerRegion } from "@aegis/shared/career/CareerRegion";
import { isCareerProductReady } from "@aegis/shared/career/isCareerProductReady";
import { getCareerProductName } from "@/career/getCareerProductName";
import type { Locale } from "@/i18n/locales";

type Params = { region: CareerRegion; locale: Locale; asOf?: string };

export function formatCareerSets({ region, locale, asOf }: Params): string {
  const names = region.opens.filter((productId) => isCareerProductReady({ productId, asOf })).map(getCareerProductName);
  return new Intl.ListFormat(locale, { type: "conjunction" }).format(names);
}
