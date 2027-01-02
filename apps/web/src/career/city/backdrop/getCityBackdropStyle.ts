import type { CSSProperties } from "react";
import { CityBackdropPlace } from "@/career/city/backdrop/CityBackdropPlace";
import { getCityBackdropPath } from "@/career/city/backdrop/getCityBackdropPath";

type Params = { place: CityBackdropPlace; isDark: boolean };
type BackdropStyle = CSSProperties & Record<`--city-${"wide" | "low" | "tall" | "calm"}`, string>;

export function getCityBackdropStyle({ place, isDark }: Params): BackdropStyle {
  const calm = CityBackdropPlace.CALM.value;
  return {
    "--city-wide": `url(${getCityBackdropPath({ place, isDark })})`,
    "--city-low": `url(${getCityBackdropPath({ place: CityBackdropPlace.LAB.value, isDark })})`,
    "--city-tall": `url(${getCityBackdropPath({ place, isDark, isTall: place !== calm })})`,
    "--city-calm": `url(${getCityBackdropPath({ place: calm, isDark })})`,
  };
}
