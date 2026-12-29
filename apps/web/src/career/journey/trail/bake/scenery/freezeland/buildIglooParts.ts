import { icePalette } from "@/career/journey/trail/bake/scenery/freezeland/icePalette";
import { carveSdfShape } from "@/career/journey/trail/bake/sdf/carveSdfShape";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";

const RADIUS = 2.25;
const ROWS = 7;
const DOOR = 2.9;

function isSeam(value: number): boolean {
  return Math.abs(value - Math.round(value)) < 0.06;
}

export function buildIglooParts(): SplatPart[] {
  const tunnel = createSdfCapsule({ from: [0, 0.25, 0.8], to: [0, 0.25, DOOR], radius: 1.05 });
  const front = createSdfBox({ centre: [0, 1, DOOR + 1.2], half: [2, 3, 1.1] });
  return [
    {
      shape: carveSdfShape({
        body: joinSdfShapes([createSdfSphere({ centre: [0, 0, 0], radius: RADIUS }), tunnel]),
        hole: joinSdfShapes([createSdfCapsule({ from: [0, 0.2, 1.6], to: [0, 0.2, DOOR + 1], radius: 0.72 }), front]),
      }),
      paint: ({ position: [x, y, z], normal }) => {
        const isDome = Math.hypot(x, y, z) > RADIUS - 0.08;
        const row = isDome
          ? (Math.asin(Math.min(1, Math.max(0, y / RADIUS))) / (Math.PI / 2)) * ROWS
          : Math.atan2(y - 0.25, x) * 1.9;
        const across = isDome
          ? (Math.atan2(x, z) / Math.PI) * (9 - Math.floor(row)) + (Math.floor(row) % 2) * 0.5
          : z * 1.4;
        if (isSeam(row) || isSeam(across)) {
          return icePalette.seam;
        }
        return normal[1] > 0.55 ? icePalette.snow[0] : icePalette.snow[1];
      },
      spacing: 0.055,
    },
    {
      shape: createSdfSphere({ centre: [0, 0.25, 1.5], radius: 0.74 }),
      paint: ({ position: [, y] }) => (y > 0.45 ? icePalette.hearth[0] : icePalette.hearth[1]),
      spacing: 0.055,
      kind: SplatKind.GLOW.value,
    },
  ];
}
