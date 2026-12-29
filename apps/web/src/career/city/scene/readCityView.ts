import type { PerspectiveCamera } from "three";
import type { PixelView } from "@/career/journey/trail/scene/PixelView";

const CITY_BACK = 30;
const HAZE_FROM = 44;
const PEAK = 0.2;

export function readCityView({ position, rotation }: PerspectiveCamera): PixelView {
  const cityBack = position.y * Math.sin(-rotation.x) + (position.z + CITY_BACK) * Math.cos(rotation.x);
  return {
    blend: { index: 0, nextIndex: 0, amount: 0 },
    focus: Math.max(0, cityBack - HAZE_FROM),
    peak: PEAK,
    getGroundHeight: () => 0,
  };
}
