import { cityStarterSpots } from "@/career/city/places/cityStarterSpots";
import { cityStarterFocus } from "@/career/city/scene/starters/cityStarterFocus";
import type { StandeeSpot } from "@/career/standee/StandeeSpot";

const { stage, height, front, sides } = cityStarterSpots;
const { frontScale, sideScale } = cityStarterFocus;

export function getCityStarterSpot(turn: number): StandeeSpot {
  const forward = (Math.cos(turn) + 0.5) / 1.5;
  const side = sides[1];
  return {
    x: stage[0] + front.x + (side.x / Math.sin((Math.PI * 2) / 3)) * Math.sin(turn),
    y: stage[1] + height,
    z: stage[2] + front.z + side.z * (1 - forward),
    scale: sideScale + (frontScale - sideScale) * Math.max(0, forward),
  };
}
