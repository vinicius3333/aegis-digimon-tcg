const WIDEST = 640;

type Params = { width: number; height: number };

export function isTrailDocked({ width, height }: Params): boolean {
  return width <= WIDEST && height > width;
}
