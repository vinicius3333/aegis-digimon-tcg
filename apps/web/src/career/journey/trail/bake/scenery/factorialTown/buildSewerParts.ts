import { buildGooParts } from "@/career/journey/trail/bake/scenery/digital/buildGooParts";
import { buildPipeParts } from "@/career/journey/trail/bake/scenery/digital/buildPipeParts";
import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { factorialPalette } from "@/career/journey/trail/bake/scenery/factorialTown/factorialPalette";
import { propPalette } from "@/career/journey/trail/bake/scenery/propPalette";
import { blendSdfShapes } from "@/career/journey/trail/bake/sdf/blendSdfShapes";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const MOUTH: TrailVector = [-0.2, 1.35, 0.55];

export function buildSewerParts(): SplatPart[] {
  const grate = createSdfBox({ centre: [2.5, 0.05, 0.7], half: [1, 0.07, 0.8] });
  return [
    ...buildGooParts({
      level: 0.03,
      tones: digitalPalette.sludge,
      crust: [0x57584f, 0x474a45, 0x6a6b5e],
      pools: [
        { x: 0.1, z: 1.2, wide: 1.45, long: 0.85 },
        { x: 1.4, z: 1.7, wide: 0.9, long: 0.55 },
      ],
    }),
    ...buildPipeParts({
      points: [[-1.6, 0.2, -0.9], [-1.6, 1.35, -0.9], [-0.2, 1.35, -0.6], MOUTH],
      radius: 0.42,
      tones: [factorialPalette.pipe[0], factorialPalette.pipe[1], factorialPalette.pipe[2]],
    }),
    {
      shape: blendSdfShapes({
        shapes: [
          createSdfSphere({ centre: [MOUTH[0], MOUTH[1], MOUTH[2] + 0.3], radius: 0.38 }),
          createSdfCapsule({
            from: [MOUTH[0], MOUTH[1] - 0.1, MOUTH[2] + 0.5],
            to: [0, 0.05, 1.3],
            radius: 0.25,
            endRadius: 0.4,
          }),
        ],
        softness: 0.2,
      }),
      paint: ({ position: [x, y] }) =>
        Math.abs(x * 4 + Math.sin(y * 3) - Math.round(x * 4 + Math.sin(y * 3))) < 0.16
          ? digitalPalette.sludge[1]
          : digitalPalette.sludge[0],
      spacing: 0.046,
      kind: SplatKind.GLOW.value,
    },
    {
      shape: grate,
      paint: ({ position: [x, , z] }) => {
        const isFrame = Math.abs(x - 2.5) > 0.86 || Math.abs(z - 0.7) > 0.66;
        const isBar = Math.abs(x * 3 - Math.round(x * 3)) < 0.24;
        return isFrame ? propPalette.steel[2] : isBar ? propPalette.iron[1] : digitalPalette.sludge[2];
      },
      spacing: 0.042,
    },
  ];
}
