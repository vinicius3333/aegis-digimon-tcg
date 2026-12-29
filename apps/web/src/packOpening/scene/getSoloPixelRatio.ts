type Params = { width: number; height: number; deviceRatio: number; isTouch: boolean; isSlow: boolean };

const PIXEL_BUDGET = 2_500_000;
const SHARPEST_RATIO = 2;
const TOUCH_RATIO = 1.5;
const SLOW_RATIO = 1;

export function getSoloPixelRatio({ width, height, deviceRatio, isTouch, isSlow }: Params): number {
  const budgetRatio = Math.sqrt(PIXEL_BUDGET / Math.max(1, width * height));
  return Math.min(deviceRatio, budgetRatio, isTouch ? TOUCH_RATIO : SHARPEST_RATIO, isSlow ? SLOW_RATIO : Infinity);
}
