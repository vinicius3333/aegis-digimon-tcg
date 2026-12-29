import { createCircuitPainter } from "@/career/journey/trail/bake/scenery/digital/createCircuitPainter";
import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { isOnCircuit } from "@/career/journey/trail/bake/scenery/digital/isOnCircuit";
import { canyonPalette } from "@/career/journey/trail/bake/scenery/greatCanyon/canyonPalette";
import { greatCanyonBones } from "@/career/journey/trail/bake/scenery/greatCanyon/greatCanyonBones";
import { propPalette } from "@/career/journey/trail/bake/scenery/propPalette";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";
import { createSdfWheel } from "@/career/journey/trail/bake/sdf/createSdfWheel";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import { roughenSdfShape } from "@/career/journey/trail/bake/sdf/roughenSdfShape";
import { shiftSdfShape } from "@/career/journey/trail/bake/sdf/shiftSdfShape";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const PILLAR_X = 1.75;
const HEIGHT = 7.6;

export const stoneLiftShape = { pulley: [0, HEIGHT + 0.2, 0.5] as TrailVector } as const;

export function buildStoneLiftParts(): SplatPart[] {
  const { pulley } = stoneLiftShape;
  const { lift, pulley: pulleyBone } = greatCanyonBones;
  const chains = [-1.05, 1.05].map((x) =>
    createSdfCapsule({ from: [x, 0.5, 0.5], to: [x * 0.45, HEIGHT - 0.1, 0.5], radius: 0.05 }),
  );
  return [
    {
      shape: roughenSdfShape({
        shape: joinSdfShapes([
          ...[-PILLAR_X, PILLAR_X].flatMap((x) => [
            createSdfBox({ centre: [x, HEIGHT / 2 - 0.2, 0], half: [0.44, HEIGHT / 2 + 0.2, 0.44] }),
            createSdfBox({ centre: [x, 0.25, 0], half: [0.66, 0.45, 0.66] }),
          ]),
          createSdfBox({ centre: [0, HEIGHT + 0.15, 0], half: [PILLAR_X + 0.75, 0.42, 0.55], rounding: 0.1 }),
        ]),
        depth: 0.03,
        frequency: 2.4,
      }),
      paint: ({ position: [, y], normal }) => {
        if (normal[1] > 0.6) {
          return canyonPalette.carved[0];
        }
        return Math.abs(y / 1.15 - Math.round(y / 1.15)) < 0.045 ? canyonPalette.carved[2] : canyonPalette.carved[1];
      },
      spacing: 0.055,
    },
    {
      shape: joinSdfShapes(
        [-PILLAR_X, PILLAR_X].map((x) =>
          createSdfBox({ centre: [x, HEIGHT / 2 + 0.2, 0.44], half: [0.2, HEIGHT / 2 - 0.7, 0.03] }),
        ),
      ),
      paint: createCircuitPainter({ board: canyonPalette.carved[2], trace: digitalPalette.data[0], pitch: 0.2 }),
      spacing: 0.042,
      kind: SplatKind.GLOW.value,
    },
    {
      shape: shiftSdfShape({
        shape: createSdfWheel({
          radius: 0.62,
          width: 0.24,
          rim: 0.2,
          hub: 0.2,
          spokes: 4,
          spokeWidth: 0.14,
          teeth: 10,
          toothDepth: 0.14,
        }),
        by: pulley,
      }),
      paint: ({ normal }) => (normal[2] > 0.6 ? propPalette.iron[1] : propPalette.iron[2]),
      spacing: 0.042,
      bone: pulleyBone,
    },
    { shape: joinSdfShapes(chains), paint: propPalette.iron[0], spacing: 0.05 },
    {
      shape: roughenSdfShape({
        shape: createSdfCylinder({ base: [0, 0.06, 0.6], height: 0.42, radius: 1.22, topRadius: 1.32 }),
        depth: 0.03,
        frequency: 3,
      }),
      paint: ({ position: [x, , z], normal }) => {
        const reach = Math.hypot(x, z - 0.6);
        if (normal[1] > 0.6) {
          return Math.abs(reach - 0.95) < 0.07 || isOnCircuit({ across: x, up: z, pitch: 0.42 })
            ? digitalPalette.data[2]
            : canyonPalette.carved[0];
        }
        return canyonPalette.carved[2];
      },
      spacing: 0.046,
      bone: lift,
    },
    {
      shape: createSdfBox({ centre: [2.65, 0.75, 0.75], half: [0.2, 0.95, 0.16] }),
      paint: ({ position: [, y], normal }) =>
        normal[2] > 0.6 && y > 1.1 && y < 1.5 ? digitalPalette.dark[0] : propPalette.yellow[0],
      spacing: 0.04,
    },
    {
      shape: createSdfSphere({ centre: [2.65, 1.3, 0.92], radius: 0.11 }),
      paint: digitalPalette.signal.green,
      spacing: 0.032,
      kind: SplatKind.BLINK.value,
    },
  ];
}
