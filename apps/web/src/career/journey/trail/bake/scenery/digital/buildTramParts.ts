import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { propPalette } from "@/career/journey/trail/bake/scenery/propPalette";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { createSdfPath } from "@/career/journey/trail/bake/sdf/createSdfPath";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import { turnSdfShape } from "@/career/journey/trail/bake/sdf/turnSdfShape";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";

const HALF_LENGTH = 3.3;
const HALF_WIDTH = 1.05;
const FLOOR = 0.62;
const ROOF = 2.95;
const DOORS = [-2.55, 2.55] as const;

function isInDoor(x: number): boolean {
  return DOORS.some((door) => Math.abs(x - door) < 0.42);
}

export function buildTramParts(): SplatPart[] {
  const middle = (FLOOR + ROOF) / 2;
  return [
    {
      shape: createSdfBox({
        centre: [0, middle, 0],
        half: [HALF_LENGTH, (ROOF - FLOOR) / 2, HALF_WIDTH],
        rounding: 0.2,
      }),
      paint: ({ position: [x, y], normal }) => {
        const isSide = Math.abs(normal[2]) > 0.6;
        if (normal[1] > 0.6) {
          return digitalPalette.concrete[1];
        }
        if (isSide && isInDoor(x)) {
          return Math.abs(Math.abs(x) - 2.55) < 0.04 || y < 0.9 ? digitalPalette.dark[0] : 0x2c7a56;
        }
        if (y < 1.02) {
          return 0x2c7a56;
        }
        if (y > 1.42 && y < 2.42) {
          const bay = isSide ? x / 0.84 : 0.5;
          return Math.abs(bay - Math.round(bay)) < 0.11 ? 0xf4e3b4 : digitalPalette.dark[2];
        }
        return Math.abs(y - 1.2) < 0.06 ? 0x2c7a56 : 0xf4e3b4;
      },
      spacing: 0.055,
    },
    {
      shape: joinSdfShapes([
        createSdfBox({ centre: [-1.6, 1.94, HALF_WIDTH], half: [0.3, 0.4, 0.05] }),
        createSdfBox({ centre: [0.84, 1.94, HALF_WIDTH], half: [0.3, 0.4, 0.05] }),
        createSdfSphere({ centre: [HALF_LENGTH, 1.2, 0.5], radius: 0.16 }),
        createSdfSphere({ centre: [HALF_LENGTH, 1.2, -0.5], radius: 0.16 }),
      ]),
      paint: propPalette.lampCore,
      spacing: 0.045,
      kind: SplatKind.GLOW.value,
    },
    {
      shape: joinSdfShapes([
        createSdfBox({ centre: [0, 0.48, 0], half: [2.5, 0.2, 0.7] }),
        ...[-1.9, -1.1, 1.1, 1.9].flatMap((x) =>
          [-0.72, 0.72].map((z) =>
            turnSdfShape({
              shape: createSdfCylinder({ base: [x, 0.26, z], height: 0.16, radius: 0.33 }),
              axis: "x",
              angle: Math.PI / 2,
              pivot: [x, 0.34, z],
            }),
          ),
        ),
      ]),
      paint: digitalPalette.dark[0],
      spacing: 0.05,
    },
    {
      shape: joinSdfShapes([
        createSdfBox({ centre: [0.2, ROOF + 0.12, 0], half: [1.3, 0.13, 0.5] }),
        createSdfPath({
          points: [
            [-0.9, ROOF + 0.2, 0],
            [-1.6, ROOF + 0.75, 0],
            [-0.8, ROOF + 1.25, 0],
          ],
          radius: 0.05,
        }),
        createSdfCapsule({ from: [-0.8, ROOF + 1.25, -0.6], to: [-0.8, ROOF + 1.25, 0.6], radius: 0.05 }),
      ]),
      paint: digitalPalette.dark[2],
      spacing: 0.046,
    },
  ];
}
