import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { paintEggMark } from "@/career/journey/trail/bake/scenery/digital/paintEggMark";
import { carveSdfShape } from "@/career/journey/trail/bake/sdf/carveSdfShape";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { createSdfEllipsoid } from "@/career/journey/trail/bake/sdf/createSdfEllipsoid";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";

const { dark, data, signal } = digitalPalette;
const GOLD = { light: 0xfff0b0, plain: 0xffd658, deep: 0xf0a63a } as const;
const BOWL = { bottom: 1.22, top: 2.36 } as const;
const HANDLE = { x: 0.74, y: 1.9, radius: 0.34, thickness: 0.085 } as const;

function createHandle(side: number): SdfShape {
  const { x: across, y: up, radius, thickness } = HANDLE;
  const reach = radius + thickness;
  return {
    measure: (x, y, z) => Math.hypot(Math.hypot(x - side * across, (y - up) * 0.86) - radius, z) - thickness,
    bounds: {
      low: [side * across - reach, up - reach / 0.86, -thickness],
      high: [side * across + reach, up + reach / 0.86, thickness],
    },
  };
}

export function buildTrophyParts(): SplatPart[] {
  const cup = carveSdfShape({
    body: joinSdfShapes([
      createSdfEllipsoid({ centre: [0, BOWL.top - 0.42, 0], radii: [0.76, BOWL.top - 0.42 - BOWL.bottom, 0.76] }),
      createSdfCylinder({ base: [0, BOWL.top - 0.5, 0], height: 0.5, radius: 0.75, topRadius: 0.86, rounding: 0.03 }),
      createHandle(-1),
      createHandle(1),
      createSdfCylinder({ base: [0, 0.78, 0], height: 0.6, radius: 0.13 }),
      createSdfSphere({ centre: [0, 1.1, 0], radius: 0.22 }),
      createSdfCylinder({ base: [0, 0.66, 0], height: 0.2, radius: 0.5, topRadius: 0.3, rounding: 0.03 }),
    ]),
    hole: createSdfCylinder({ base: [0, BOWL.top - 0.5, 0], height: 1, radius: 0.66, topRadius: 0.9 }),
  });
  return [
    {
      shape: cup,
      paint: ({ position: [x, y, z], normal }) => {
        const turn = Math.atan2(x, z);
        const isBowl = y > BOWL.bottom && Math.hypot(x, z) < 0.87;
        const emblem =
          isBowl && z > 0.3 ? paintEggMark({ x: turn * 0.74, y: y - 1.86, height: 0.58, mark: signal.red }) : undefined;
        if (emblem) {
          return emblem;
        }
        if (y > BOWL.top - 0.12 || normal[1] > 0.6) {
          return GOLD.light;
        }
        if (Math.abs(y - BOWL.top + 0.17) < 0.03 || y < BOWL.bottom + 0.16) {
          return GOLD.deep;
        }
        if (isBowl && (Math.abs(turn + 0.86) < 0.11 || Math.abs(turn + 0.62) < 0.04)) {
          return GOLD.light;
        }
        return isBowl && Math.abs(turn - 0.98) < 0.2 ? GOLD.deep : GOLD.plain;
      },
      spacing: 0.034,
    },
    {
      shape: joinSdfShapes([
        createSdfCylinder({ base: [0, 0, 0], height: 0.28, radius: 0.98 }),
        createSdfCylinder({ base: [0, 0.26, 0], height: 0.42, radius: 0.76, topRadius: 0.68 }),
      ]),
      paint: ({ position: [, y], normal }) =>
        normal[1] < 0.5 && Math.abs(y - 0.15) < 0.045 ? data[0] : normal[1] > 0.5 ? dark[2] : dark[0],
      spacing: 0.04,
    },
    {
      shape: createSdfCylinder({ base: [0, 0.26, 0], height: 0.07, radius: 0.84 }),
      paint: GOLD.plain,
      spacing: 0.034,
    },
    {
      shape: createSdfBox({ centre: [0, 0.5, 0.73], half: [0.34, 0.12, 0.04] }),
      paint: ({ position: [x, y] }) => {
        const isText = Math.abs(x) < 0.24 && (Math.abs(y - 0.535) < 0.018 || Math.abs(y - 0.465) < 0.018);
        return isText ? GOLD.deep : GOLD.light;
      },
      spacing: 0.03,
    },
  ];
}
