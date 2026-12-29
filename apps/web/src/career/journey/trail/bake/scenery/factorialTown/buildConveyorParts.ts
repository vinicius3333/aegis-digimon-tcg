import { factorialPalette } from "@/career/journey/trail/bake/scenery/factorialTown/factorialPalette";
import { factorialTownBones } from "@/career/journey/trail/bake/scenery/factorialTown/factorialTownBones";
import { propPalette } from "@/career/journey/trail/bake/scenery/propPalette";
import { carveSdfShape } from "@/career/journey/trail/bake/sdf/carveSdfShape";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";

const HALF_LENGTH = 3.4;
const BELT = 1.15;
const GAP = 1.7;
const BOXES = 4;

export const conveyorShape = { step: GAP } as const;

export function buildConveyorParts(): SplatPart[] {
  const booths = [-1, 1].map((side) =>
    carveSdfShape({
      body: createSdfBox({ centre: [side * HALF_LENGTH, 1.35, 0], half: [0.95, 1.5, 1.05] }),
      hole: createSdfBox({ centre: [side * (HALF_LENGTH - 0.8), 1.72, 0], half: [1, 0.6, 0.68] }),
    }),
  );
  return [
    {
      shape: joinSdfShapes([createSdfBox({ centre: [0, BELT - 0.14, 0], half: [HALF_LENGTH, 0.14, 0.62] })]),
      paint: ({ position: [x], normal }) =>
        normal[1] > 0.6 && Math.abs(x * 1.6 - Math.round(x * 1.6)) < 0.12 ? propPalette.tyre[2] : propPalette.tyre[0],
      spacing: 0.048,
    },
    {
      shape: joinSdfShapes([
        ...[-0.68, 0.68].map((z) => createSdfBox({ centre: [0, BELT - 0.12, z], half: [HALF_LENGTH, 0.17, 0.06] })),
        ...[-1.6, 0, 1.6].flatMap((x) =>
          [-0.6, 0.6].map((z) => createSdfBox({ centre: [x, 0.4, z], half: [0.09, 0.62, 0.09] })),
        ),
      ]),
      paint: propPalette.yellow[0],
      spacing: 0.046,
    },
    {
      shape: joinSdfShapes(booths),
      paint: ({ position: [x, y, z], normal }) => {
        if (y < 0.42) {
          const stripe = (x + z + y) * 1.8;
          return stripe - Math.floor(stripe) < 0.5 ? propPalette.yellow[0] : propPalette.hazard;
        }
        if (normal[1] > 0.6) {
          return factorialPalette.wall[0];
        }
        return Math.abs(y - 2.55) < 0.07 ? factorialPalette.wall[2] : factorialPalette.tank[0];
      },
      spacing: 0.052,
    },
    {
      shape: joinSdfShapes(
        [-1, 1].map((side) => createSdfSphere({ centre: [side * HALF_LENGTH, 2.98, 0.5], radius: 0.16 })),
      ),
      paint: factorialPalette.alarm,
      spacing: 0.04,
      kind: SplatKind.BLINK.value,
      phase: 2,
    },
    {
      shape: joinSdfShapes(
        Array.from({ length: BOXES }, (_, index) =>
          createSdfBox({
            centre: [(index - BOXES / 2) * GAP, BELT + 0.42, 0],
            half: [0.42, 0.42, 0.42],
          }),
        ),
      ),
      paint: ({ position: [x, , z], normal }) => {
        const own = x / GAP - Math.round(x / GAP);
        const tape = Math.abs(normal[0]) > 0.6 ? Math.abs(z) : Math.abs(own * GAP);
        return tape < 0.09 ? propPalette.wood[3] : normal[1] > 0.6 ? propPalette.wood[2] : propPalette.wood[0];
      },
      spacing: 0.045,
      bone: factorialTownBones.boxes,
    },
  ];
}
