import { calmScenery } from "@/career/journey/trail/bake/region/calmScenery";
import { getSplatSpacing } from "@/career/journey/trail/bake/region/getSplatSpacing";
import type { RegionPoint, RegionSite } from "@/career/journey/trail/bake/region/RegionPlan";
import { infinityPalette } from "@/career/journey/trail/bake/scenery/mountInfinity/infinityPalette";
import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import { createSdfShard } from "@/career/journey/trail/bake/sdf/createSdfShard";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import { roughenSdfShape } from "@/career/journey/trail/bake/sdf/roughenSdfShape";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

export type Spire = { point: RegionPoint; height: number; radius: number; isCracked?: boolean };

const SIDE_SHARDS = [
  { turn: 0.5, away: 0.95, tall: 0.55, wide: 0.62 },
  { turn: 2.7, away: 0.9, tall: 0.42, wide: 0.6 },
  { turn: 4.4, away: 0.8, tall: 0.68, wide: 0.6 },
] as const;
const CRACK = [
  [0.1, 0.1],
  [-0.12, 0.24],
  [0.14, 0.38],
  [-0.05, 0.52],
  [0.05, 0.62],
] as const;

type Params = { spire: Spire; site: RegionSite };

export function buildSpireParts({
  spire: { point, height, radius, isCracked = false },
  site: { getSpot, paintRock, random },
}: Params): SplatPart[] {
  const [x, y, z] = getSpot(point);
  const spacing = getSplatSpacing(Math.max(0, Math.abs(x) - radius * 1.8)) + 0.01;
  const turn = random();
  const crack = CRACK.map(([across, rise]): TrailVector => {
    const reach = radius * (1.07 - 0.22 * rise);
    return [x + across * radius, y + rise * height, z + reach];
  });
  return [
    {
      shape: roughenSdfShape({
        shape: joinSdfShapes([
          createSdfShard({ base: [x, y - 0.6, z], height: height + 0.6, radius, sides: 5, turn }),
          ...SIDE_SHARDS.map((shard) =>
            createSdfShard({
              base: [
                x + Math.cos(shard.turn + turn) * shard.away * radius,
                y - 0.6,
                z + Math.sin(shard.turn + turn) * shard.away * radius,
              ],
              height: height * shard.tall + 0.6,
              radius: radius * shard.wide,
              sides: 5,
              turn: turn + shard.turn,
            }),
          ),
        ]),
        depth: calmScenery.rockRoughness * 1.4,
        frequency: 0.9,
      }),
      paint: paintRock,
      spacing,
    },
    ...(isCracked
      ? [
          {
            shape: joinSdfShapes(
              crack
                .slice(1)
                .map((to, index) => createSdfCapsule({ from: crack[index]!, to, radius: 0.16, endRadius: 0.11 })),
            ),
            paint: infinityPalette.rune[0],
            spacing: 0.05,
            kind: SplatKind.GLOW.value,
          },
        ]
      : []),
  ];
}
