import { createStripePainter } from "@/career/journey/trail/bake/scenery/digital/createStripePainter";
import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { factorialPalette } from "@/career/journey/trail/bake/scenery/factorialTown/factorialPalette";
import { factorialTownBones } from "@/career/journey/trail/bake/scenery/factorialTown/factorialTownBones";
import { propPalette } from "@/career/journey/trail/bake/scenery/propPalette";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const HEIGHT = 6.4;
const CABIN = 1.75;
const FLOORS = [1.6, 3.2, 4.8] as const;

export const controlTowerShape = { radar: [0, HEIGHT + 2.7, 0] as TrailVector } as const;

export function buildControlTowerParts(): SplatPart[] {
  const { radar } = controlTowerShape;
  const legs = [-1, 1].flatMap((sideX) =>
    [-1, 1].map((sideZ) =>
      createSdfCapsule({
        from: [sideX * 1.15, -0.4, sideZ * 1.15],
        to: [sideX * 0.7, HEIGHT, sideZ * 0.7],
        radius: 0.14,
      }),
    ),
  );
  const braces = FLOORS.flatMap((level) => {
    const reach = 1.15 - (level / HEIGHT) * 0.45;
    return [-1, 1].flatMap((side) => [
      createSdfCapsule({ from: [-reach, level, side * reach], to: [reach, level, side * reach], radius: 0.08 }),
      createSdfCapsule({ from: [side * reach, level, -reach], to: [side * reach, level, reach], radius: 0.08 }),
      createSdfCapsule({ from: [-reach, level - 1.5, side * reach], to: [reach, level, side * reach], radius: 0.06 }),
    ]);
  });
  return [
    {
      shape: joinSdfShapes([...legs, ...braces]),
      paint: ({ position: [, y] }) =>
        Math.floor(y / 1.6) % 2 === 0 ? factorialPalette.stripe[0] : factorialPalette.stripe[1],
      spacing: 0.055,
    },
    {
      shape: joinSdfShapes([
        createSdfCylinder({ base: [0, HEIGHT - 0.1, 0], height: 0.4, radius: CABIN + 0.35 }),
        createSdfCylinder({
          base: [0, HEIGHT + 1.45, 0],
          height: 0.35,
          radius: CABIN + 0.3,
          topRadius: 1.2,
        }),
        createSdfCapsule({ from: [0, HEIGHT + 1.6, 0], to: radar, radius: 0.09 }),
      ]),
      paint: ({ position, normal }) =>
        normal[1] < 0.5 && position[1] < HEIGHT + 0.4
          ? createStripePainter({ tones: [propPalette.yellow[0], digitalPalette.dark[0]], width: 0.36 })({
              position,
              normal,
            })
          : factorialPalette.wall[0],
      spacing: 0.055,
    },
    {
      shape: createSdfCylinder({ base: [0, HEIGHT + 0.25, 0], height: 1.25, radius: CABIN, topRadius: CABIN + 0.15 }),
      paint: ({ position: [x, , z] }) => {
        const pane = (Math.atan2(x, z) / (Math.PI * 2)) * 10;
        return Math.abs(pane - Math.round(pane)) < 0.09 ? factorialPalette.roof[1] : 0x9ff0e4;
      },
      spacing: 0.052,
      kind: SplatKind.GLOW.value,
    },
    {
      shape: joinSdfShapes([
        createSdfBox({ centre: [0, radar[1], 0], half: [1.15, 0.3, 0.07] }),
        createSdfBox({ centre: [0, radar[1], 0.2], half: [0.08, 0.08, 0.22] }),
      ]),
      paint: ({ position: [x] }) =>
        Math.abs(x * 3 - Math.round(x * 3)) < 0.13 ? factorialPalette.wall[2] : factorialPalette.stripe[1],
      spacing: 0.05,
      bone: factorialTownBones.radar,
    },
    {
      shape: createSdfSphere({ centre: [0, radar[1] + 0.5, 0], radius: 0.18 }),
      paint: factorialPalette.alarm,
      spacing: 0.04,
      kind: SplatKind.BLINK.value,
      phase: 1,
    },
  ];
}
