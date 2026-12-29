const NARROW_STAGE = 640;
const NARROW_PIXEL = 1.5;
const WIDE_PIXEL = 2;

type Params = { width: number; devicePixelRatio: number };

export function getTrailPixelSize({ width, devicePixelRatio }: Params): number {
  const base = width < NARROW_STAGE ? NARROW_PIXEL : WIDE_PIXEL;
  const ratio = devicePixelRatio > 0 ? devicePixelRatio : 1;
  return Math.max(1, Math.round(base * ratio)) / ratio;
}
