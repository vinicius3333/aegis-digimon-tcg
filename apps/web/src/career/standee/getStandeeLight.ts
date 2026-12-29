import { MathUtils } from "three";

const SELECTED = 1;
const RESTING = 0.74;
const FULL = 1;

type Params = { light: number; selectedShare: number };

export function getStandeeLight({ light, selectedShare }: Params): number {
  return Math.min(FULL, light * MathUtils.lerp(RESTING, SELECTED, selectedShare));
}
