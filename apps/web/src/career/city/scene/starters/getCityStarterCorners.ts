import { Vector3 } from "three";
import { cityStandShape } from "@/career/city/places/cityStandShape";
import { cityStarterSpots } from "@/career/city/places/cityStarterSpots";
import { getCityStarterSpot } from "@/career/city/scene/starters/getCityStarterSpot";

const { height, lean } = cityStandShape;
const { stage, front, sides } = cityStarterSpots;

export function getCityStarterCorners(turn: number): Vector3[] {
  const { x, y, z, scale } = getCityStarterSpot(turn);
  const { radius } = turn === 0 ? front : sides[0];
  const top = height * scale;
  return [-1, 1].flatMap((side) => [
    new Vector3(x + side * radius, stage[1], z),
    new Vector3(x, stage[1], z + radius),
    new Vector3(x + side * radius, y + top * Math.cos(lean), z - top * Math.sin(lean)),
  ]);
}
