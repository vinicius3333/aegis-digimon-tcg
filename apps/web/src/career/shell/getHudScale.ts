const BASE = { width: 1280, height: 740 };
const LARGEST = 1.6;

type Params = { width: number; height: number };

export function getHudScale({ width, height }: Params): number {
  const fit = Math.min(width / BASE.width, height / BASE.height, LARGEST);
  return Math.max(1, Math.round(fit * 100) / 100);
}
