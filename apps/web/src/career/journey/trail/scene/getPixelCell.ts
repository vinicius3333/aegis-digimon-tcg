const MOST_PIXELS = 2.6e6;

type Params = { width: number; height: number };

export function getPixelCell({ width, height }: Params): number {
  return Math.max(1, Math.ceil(Math.sqrt((width * height) / MOST_PIXELS)));
}
