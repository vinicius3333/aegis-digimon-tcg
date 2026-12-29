import { factorialPalette } from "@/career/journey/trail/bake/scenery/factorialTown/factorialPalette";
import { factorialTownBones } from "@/career/journey/trail/bake/scenery/factorialTown/factorialTownBones";
import { propPalette } from "@/career/journey/trail/bake/scenery/propPalette";
import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { createSdfEllipsoid } from "@/career/journey/trail/bake/sdf/createSdfEllipsoid";
import { createSdfWheel } from "@/career/journey/trail/bake/sdf/createSdfWheel";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import { shiftSdfShape } from "@/career/journey/trail/bake/sdf/shiftSdfShape";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const RADIUS = 1.9;
const HEIGHT = 4.2;

export const tankShape = {
  valve: [3.3, 1.5, 1.45] as TrailVector,
  vent: [4.6, 2.35, 1] as TrailVector,
} as const;

export function buildTankParts(): SplatPart[] {
  const { valve, vent } = tankShape;
  const run: readonly TrailVector[] = [[1.5, 0.9, 1], [vent[0], 0.9, vent[2]], vent];
  return [
    {
      shape: joinSdfShapes([
        createSdfCylinder({ base: [0, -0.3, 0], height: HEIGHT + 0.3, radius: RADIUS }),
        createSdfEllipsoid({ centre: [0, HEIGHT, 0], radii: [RADIUS, 0.75, RADIUS] }),
      ]),
      paint: ({ position: [x, y, z], normal }) => {
        if (y < 0.35) {
          return factorialPalette.concrete[1];
        }
        if (Math.abs(y - 2.3) < 0.36) {
          const stripe = (Math.atan2(z, x) * RADIUS + y) * 1.05;
          return stripe - Math.floor(stripe) < 0.5 ? propPalette.yellow[0] : propPalette.hazard;
        }
        if (Math.abs((y / 1.4) % 1) < 0.05) {
          return factorialPalette.tank[1];
        }
        return normal[1] > 0.5 ? factorialPalette.tank[2] : factorialPalette.tank[0];
      },
      spacing: 0.06,
    },
    {
      shape: joinSdfShapes([
        ...run.slice(1).map((to, index) => createSdfCapsule({ from: run[index]!, to, radius: 0.26 })),
        ...[1.9, 3.3].map((x) => createSdfCapsule({ from: [x - 0.08, 0.9, 1], to: [x + 0.08, 0.9, 1], radius: 0.36 })),
        createSdfCylinder({ base: [vent[0], vent[1] - 0.05, vent[2]], height: 0.26, radius: 0.38 }),
        createSdfCapsule({ from: [valve[0], 0.9, 1], to: [valve[0], valve[1], 1.1], radius: 0.09 }),
        createSdfCapsule({ from: [valve[0], valve[1], 1.1], to: valve, radius: 0.08 }),
      ]),
      paint: ({ normal }) =>
        normal[1] > 0.45
          ? factorialPalette.pipe[2]
          : normal[1] < -0.3
            ? factorialPalette.pipe[1]
            : factorialPalette.pipe[0],
      spacing: 0.046,
    },
    {
      shape: shiftSdfShape({
        shape: createSdfWheel({ radius: 0.44, width: 0.1, rim: 0.1, hub: 0.11, spokes: 4, spokeWidth: 0.08 }),
        by: valve,
      }),
      paint: factorialPalette.stripe[0],
      spacing: 0.036,
      bone: factorialTownBones.valve,
    },
  ];
}
