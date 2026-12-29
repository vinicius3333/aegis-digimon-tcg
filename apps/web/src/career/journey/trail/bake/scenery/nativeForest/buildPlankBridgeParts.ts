import { propPalette } from "@/career/journey/trail/bake/scenery/propPalette";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SplatPart, SurfacePoint } from "@/career/journey/trail/bake/SplatPart";

const HALF_LENGTH = 1.95;
const HALF_WIDTH = 1.3;
const ARCH = 0.34;
const BOARDS = 9;
const HALF_THICK = 0.08;
const LIP = 0.02;

function getDeck(x: number): number {
  return 0.12 + ARCH * (1 - (x / HALF_LENGTH) ** 2);
}

function paintBoard({ position: [x, y] }: SurfacePoint): number {
  const index = Math.min(BOARDS - 1, Math.max(0, Math.floor((x / HALF_LENGTH / 2 + 0.5) * BOARDS)));
  const middle = ((index + 0.5) / BOARDS - 0.5) * HALF_LENGTH * 2;
  if (y < getDeck(middle) + HALF_THICK - LIP) {
    return propPalette.wood[1];
  }
  return index % 3 === 1 ? propPalette.wood[2] : propPalette.wood[3];
}

export function buildPlankBridgeParts(): SplatPart[] {
  const boards = Array.from({ length: BOARDS }, (_, index) => {
    const x = ((index + 0.5) / BOARDS - 0.5) * HALF_LENGTH * 2;
    return createSdfBox({
      centre: [x, getDeck(x), 0],
      half: [HALF_LENGTH / BOARDS - 0.025, HALF_THICK, HALF_WIDTH + Math.sin(index * 2.3) * 0.05],
    });
  });
  const stands = [-HALF_LENGTH + 0.2, 0, HALF_LENGTH - 0.2];
  const rails = [-HALF_WIDTH, HALF_WIDTH].flatMap((z) => [
    ...stands.map((x) => createSdfBox({ centre: [x, getDeck(x) + 0.3, z], half: [0.09, 0.62, 0.09] })),
    ...stands.slice(1).map((x, index) =>
      createSdfCapsule({
        from: [stands[index]!, getDeck(stands[index]!) + 0.72, z],
        to: [x, getDeck(x) + 0.72, z],
        radius: 0.07,
      }),
    ),
  ]);
  return [
    { shape: joinSdfShapes(boards), paint: paintBoard, spacing: 0.044 },
    { shape: joinSdfShapes(rails), paint: propPalette.wood[0], spacing: 0.042 },
  ];
}
