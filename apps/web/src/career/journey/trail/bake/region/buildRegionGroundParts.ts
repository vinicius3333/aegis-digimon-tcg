import type { RegionGround } from "@/career/journey/trail/bake/region/RegionGround";
import type { SplatPainter, SplatPart } from "@/career/journey/trail/bake/SplatPart";
import type { TrailRegionReach } from "@/career/journey/trail/getTrailRegionReach";
import { splatRegion } from "@/career/journey/trail/splat/splatRegion";

const TILE = 2;
const SLOPE = 0.86;
const SPACING = [
  { before: 10, spacing: 0.09 },
  { before: 15, spacing: 0.13 },
  { before: 22, spacing: 0.18 },
] as const;
const FAR_SPACING = 0.25;
const BORDER_SPACING = { near: 0.08, far: 0.15 } as const;
const BORDER_REACH = 10;
const BORDER_CHECKS = Array.from({ length: 21 }, (_, index) => index / 20);

type Params = {
  ground: RegionGround;
  reach: TrailRegionReach;
  paint: SplatPainter;
  plainColors: ReadonlySet<number>;
};

type BorderParams = {
  x: number;
  distance: number;
  deep: number;
  paint: SplatPainter;
  plainColors: ReadonlySet<number>;
};

function hasColorBorder({ x, distance, deep, paint, plainColors }: BorderParams): boolean {
  const marked = BORDER_CHECKS.flatMap((across) =>
    BORDER_CHECKS.map((along) =>
      plainColors.has(paint({ position: [x + across * TILE, 0, -distance - along * deep], normal: [0, 1, 0] })),
    ),
  );
  return marked.includes(true) && marked.includes(false);
}

function getPlainSpacing(offset: number): number {
  return SPACING.find(({ before }) => offset < before)?.spacing ?? FAR_SPACING;
}

export function buildRegionGroundParts({ ground, reach, paint, plainColors }: Params): SplatPart[] {
  const parts: SplatPart[] = [];
  for (let distance = reach.start; distance < reach.end; distance += TILE) {
    const deep = Math.min(TILE, reach.end - distance);
    for (let x = -splatRegion.halfWidth; x < splatRegion.halfWidth; x += TILE) {
      let low = Infinity;
      let high = -Infinity;
      for (let stepX = 0; stepX <= TILE; stepX += 0.25) {
        for (let stepZ = 0; stepZ <= deep; stepZ += 0.25) {
          const height = ground.getHeight(x + stepX, distance + stepZ);
          low = Math.min(low, height);
          high = Math.max(high, height);
        }
      }
      const offset = Math.min(Math.abs(x), Math.abs(x + TILE));
      const borderSpacing = offset < BORDER_REACH ? BORDER_SPACING.near : BORDER_SPACING.far;
      parts.push({
        shape: {
          measure: (atX, atY, atZ) => (atY - ground.getHeight(atX, -atZ)) * SLOPE,
          bounds: { low: [x, low - 0.1, -distance - deep], high: [x + TILE, high + 0.1, -distance] },
        },
        paint,
        spacing: hasColorBorder({ x, distance, deep, paint, plainColors }) ? borderSpacing : getPlainSpacing(offset),
      });
    }
  }
  return parts;
}
