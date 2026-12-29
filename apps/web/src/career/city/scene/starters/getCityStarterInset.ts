import type { CityInset } from "@/career/city/scene/CityInset";

const TOP = 56;
const BOTTOM = 0.21;
const SIDE = 4;

type Params = { height: number };

export function getCityStarterInset({ height }: Params): CityInset {
  return { top: TOP, right: SIDE, bottom: height * BOTTOM, left: SIDE };
}
