import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { propPalette } from "@/career/journey/trail/bake/scenery/propPalette";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { createSdfEllipsoid } from "@/career/journey/trail/bake/sdf/createSdfEllipsoid";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";

const RADIUS = 2.45;
const WALL = 2.3;
const EAVES = 3.35;
const CROWN = 5.3;
const DOOR_HALF = 0.68;
const TIMBERS = 11;

function getTurn(x: number, z: number): number {
  return (Math.atan2(x, z) / (Math.PI * 2)) * TIMBERS;
}

export function buildElderHouseParts(): SplatPart[] {
  const roof = createSdfCylinder({
    base: [0, WALL - 0.45, 0],
    height: 1.05,
    radius: EAVES,
    topRadius: 2.5,
    rounding: 0.2,
  });
  const windows = [-1, 1].map((side) => {
    const turn = side * 0.86;
    return createSdfSphere({ centre: [Math.sin(turn) * RADIUS, 1.35, Math.cos(turn) * RADIUS], radius: 0.4 });
  });
  return [
    {
      shape: createSdfCylinder({ base: [0, -0.4, 0], height: WALL + 0.6, radius: RADIUS }),
      paint: ({ position: [x, y, z] }) => {
        const turn = getTurn(x, z);
        if (y < 0.42) {
          return Math.abs(turn * 2 - Math.round(turn * 2)) < 0.1 ? 0x6b6f74 : 0x949a98;
        }
        return Math.abs(turn - Math.round(turn)) < 0.075 ? propPalette.wood[1] : 0xf3e2bb;
      },
      spacing: 0.056,
    },
    {
      shape: joinSdfShapes([
        roof,
        createSdfEllipsoid({ centre: [0, WALL + 0.35, 0], radii: [2.75, CROWN - WALL - 0.35, 2.75] }),
      ]),
      paint: ({ position: [x, y, z], normal }) => {
        if (normal[1] < -0.3) {
          return propPalette.woodDark[0];
        }
        const layer = y / 0.42;
        if (layer - Math.floor(layer) < 0.14) {
          return 0xb0532f;
        }
        const tile = getTurn(x, z) * 3 + (Math.floor(layer) % 2) * 0.5;
        return Math.abs(tile - Math.round(tile)) < 0.06 ? 0xb0532f : y > 4.3 ? 0xee8a55 : 0xdd7143;
      },
      spacing: 0.056,
    },
    {
      shape: joinSdfShapes([
        createSdfBox({ centre: [0, 0.75, RADIUS], half: [DOOR_HALF, 0.8, 0.12] }),
        createSdfEllipsoid({ centre: [0, 1.5, RADIUS], radii: [DOOR_HALF, DOOR_HALF, 0.12] }),
      ]),
      paint: ({ position: [x, y] }) => {
        if (Math.hypot(x - 0.38, y - 0.9) < 0.09) {
          return propPalette.gold[0];
        }
        return Math.abs(x * 3 - Math.round(x * 3)) < 0.12 ? propPalette.woodDark[0] : propPalette.wood[0];
      },
      spacing: 0.042,
    },
    {
      shape: joinSdfShapes(windows),
      paint: ({ position: [x, y] }) =>
        Math.abs(y - 1.35) < 0.05 || Math.abs(Math.abs(x) - Math.sin(0.86) * RADIUS) < 0.05
          ? propPalette.wood[1]
          : propPalette.lampGlass,
      spacing: 0.044,
      kind: SplatKind.GLOW.value,
    },
    {
      shape: joinSdfShapes([
        createSdfCylinder({ base: [1.5, WALL + 1.2, -0.9], height: 2, radius: 0.24 }),
        createSdfCylinder({ base: [1.5, WALL + 3, -0.9], height: 0.24, radius: 0.36 }),
        createSdfCapsule({ from: [-0.6, CROWN - 0.6, 0.4], to: [-0.6, CROWN + 1.1, 0.4], radius: 0.05 }),
        ...[0.55, 0.9].map((level, index) =>
          createSdfCapsule({
            from: [-1.15 + index * 0.18, CROWN + level, 0.4],
            to: [-0.05 - index * 0.18, CROWN + level, 0.4],
            radius: 0.045,
          }),
        ),
      ]),
      paint: digitalPalette.dark[2],
      spacing: 0.044,
    },
  ];
}
