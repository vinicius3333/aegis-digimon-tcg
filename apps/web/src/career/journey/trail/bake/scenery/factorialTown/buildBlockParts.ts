import { factorialPalette } from "@/career/journey/trail/bake/scenery/factorialTown/factorialPalette";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";

const FLOOR = 1.7;
const BAY = 1.5;

type Params = { halfWidth: number; height: number; spacing: number; seed: number };

export function buildBlockParts({ halfWidth, height, spacing, seed }: Params): SplatPart[] {
  const bays = Math.floor((halfWidth * 2 - 0.6) / BAY);
  const floors = Math.floor((height - 1.2) / FLOOR);
  const places = Array.from({ length: bays * floors }, (_, index) => ({
    x: ((index % bays) - (bays - 1) / 2) * BAY,
    y: 1.7 + Math.floor(index / bays) * FLOOR,
    isLit: (index * 7 + seed * 3) % 5 < 2,
  }));
  function buildWindows(isLit: boolean): SplatPart[] {
    const own = places.filter((place) => place.isLit === isLit);
    return own.length === 0
      ? []
      : [
          {
            shape: joinSdfShapes(own.map(({ x, y }) => createSdfBox({ centre: [x, y, 1.88], half: [0.4, 0.48, 0.2] }))),
            paint: isLit ? factorialPalette.glass[0] : factorialPalette.roof[1],
            spacing: 0.1,
            kind: isLit ? SplatKind.GLOW.value : SplatKind.LIT.value,
          },
        ];
  }
  return [
    {
      shape: joinSdfShapes([
        createSdfBox({ centre: [0, height / 2 - 0.3, 0], half: [halfWidth, height / 2 + 0.3, 2] }),
        createSdfBox({ centre: [0, height, 0], half: [halfWidth + 0.15, 0.22, 2.15] }),
        createSdfCylinder({ base: [halfWidth * 0.4, height, -0.4], height: 1.5, radius: 0.7 }),
      ]),
      paint: ({ position: [, y], normal }) => {
        if (normal[1] > 0.6) {
          return factorialPalette.concrete[0];
        }
        return y < 0.6 || y > height - 0.24 ? factorialPalette.wall[2] : factorialPalette.wall[seed % 2 === 0 ? 0 : 1];
      },
      spacing,
    },
    ...buildWindows(true),
    ...buildWindows(false),
  ];
}
