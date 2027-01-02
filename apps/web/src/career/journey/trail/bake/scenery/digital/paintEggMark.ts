import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";

const WIDTH = 0.38;
const NARROWING = 0.2;
const ZIGZAG = { teeth: 3, rise: 0.17, middle: -0.02, thickness: 0.13 } as const;

type Params = { x: number; y: number; height: number; mark: number };

export function paintEggMark({ x, y, height, mark }: Params): number | undefined {
  const rise = y / (height / 2);
  const reach = WIDTH * height * Math.sqrt(Math.max(0, 1 - rise * rise)) * (1 - NARROWING * rise);
  if (Math.abs(rise) >= 1 || Math.abs(x) > reach) {
    return undefined;
  }
  const turn = (x / (WIDTH * height)) * ZIGZAG.teeth * 0.5 + 40;
  const zigzag = Math.abs(turn - Math.floor(turn) - 0.5) * 2 * ZIGZAG.rise * 2 - ZIGZAG.rise;
  return Math.abs(rise - ZIGZAG.middle - zigzag) < ZIGZAG.thickness ? mark : digitalPalette.shell[0];
}
