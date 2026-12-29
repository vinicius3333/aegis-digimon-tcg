import { cityTones } from "@/career/city/bake/cityTones";
import { getCityHeight } from "@/career/city/bake/getCityHeight";
import type { CityPoint } from "@/career/city/places/CityLot";
import type { SplatPainter, SplatPart } from "@/career/journey/trail/bake/SplatPart";

const TILE = 2;
const SLOPE = 0.86;
const BORDER_SPACING = 0.08;
const BORDER_TONES: readonly number[] = [cityTones.pavingEdge, cityTones.padEdge];
const BORDER_CHECKS = Array.from({ length: 21 }, (_, index) => (index / 20) * TILE);
const SPACING = { heart: 0.1, edge: 0.16, far: 0.27 } as const;
const HEART = { x: 0, z: -9, halfWidth: 14, halfDepth: 23 } as const;

type Params = { low: CityPoint; high: CityPoint; paint: SplatPainter };

type BorderParams = { x: number; z: number; paint: SplatPainter };

function getSpacing(x: number, z: number): number {
  const outside = Math.max(Math.abs(x - HEART.x) - HEART.halfWidth, Math.abs(z - HEART.z) - HEART.halfDepth);
  if (outside <= 0) {
    return SPACING.heart;
  }
  return outside < 8 ? SPACING.edge : SPACING.far;
}

function hasPathBorder({ x, z, paint }: BorderParams): boolean {
  return BORDER_CHECKS.some((across) =>
    BORDER_CHECKS.some((along) =>
      BORDER_TONES.includes(paint({ position: [x + across, 0, z + along], normal: [0, 1, 0] })),
    ),
  );
}

export function buildCityGroundParts({ low, high, paint }: Params): SplatPart[] {
  const parts: SplatPart[] = [];
  for (let x = low[0]; x < high[0]; x += TILE) {
    for (let z = low[1]; z < high[1]; z += TILE) {
      const farX = Math.min(high[0], x + TILE);
      const farZ = Math.min(high[1], z + TILE);
      const heights = [0, 0.25, 0.5, 0.75, 1].flatMap((across) =>
        [0, 0.25, 0.5, 0.75, 1].map((along) =>
          getCityHeight({ x: x + (farX - x) * across, z: z + (farZ - z) * along }),
        ),
      );
      parts.push({
        shape: {
          measure: (atX, atY, atZ) => (atY - getCityHeight({ x: atX, z: atZ })) * SLOPE,
          bounds: { low: [x, Math.min(...heights) - 0.2, z], high: [farX, Math.max(...heights) + 0.2, farZ] },
        },
        paint,
        spacing: hasPathBorder({ x, z, paint }) ? BORDER_SPACING : getSpacing((x + farX) / 2, (z + farZ) / 2),
      });
    }
  }
  return parts;
}
