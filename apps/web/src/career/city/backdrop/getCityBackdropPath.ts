import type { CityBackdropPlace } from "@/career/city/backdrop/CityBackdropPlace";
import { getThemedStillPath } from "@/career/getThemedStillPath";

type Params = { place: CityBackdropPlace; isDark: boolean; isTall?: boolean };

export function getCityBackdropPath({ place, isDark, isTall = false }: Params): string {
  return getThemedStillPath({ path: `/career-trail/backdrop/${isTall ? "tall/" : ""}${place}.webp`, isDark });
}
