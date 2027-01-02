import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { blendSdfShapes } from "@/career/journey/trail/bake/sdf/blendSdfShapes";
import { carveSdfShape } from "@/career/journey/trail/bake/sdf/carveSdfShape";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { createSdfEllipsoid } from "@/career/journey/trail/bake/sdf/createSdfEllipsoid";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import { roughenSdfShape } from "@/career/journey/trail/bake/sdf/roughenSdfShape";
import { terraceSdfShape } from "@/career/journey/trail/bake/sdf/terraceSdfShape";
import type { SplatPainter, SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

type Params = { paintRock: SplatPainter };

const TABLET: TrailVector = [3.7, 1.1, 2.5];

function getDeviceMark(x: number, y: number): "line" | "screen" | undefined {
  const across = Math.abs(x);
  const up = Math.abs(y);
  const edge = Math.max(across - 0.4, up - 0.44, (across + up - 0.68) * 0.7);
  if (Math.abs(edge) < 0.045) {
    return "line";
  }
  if (Math.max(across, Math.abs(y - 0.06)) < 0.2) {
    return "screen";
  }
  return Math.hypot(across - 0.18, y + 0.32) < 0.06 ? "line" : undefined;
}

export function buildAncestorCaveParts({ paintRock }: Params): SplatPart[] {
  const mouth = joinSdfShapes([
    createSdfEllipsoid({ centre: [0, 0.6, 2], radii: [1.45, 2.1, 2.9] }),
    createSdfEllipsoid({ centre: [0, 0.4, -0.4], radii: [1.9, 1.9, 1.6] }),
  ]);
  const slab = createSdfBox({ centre: TABLET, half: [0.85, 1.35, 0.2], rounding: 0.1 });
  return [
    {
      shape: carveSdfShape({
        body: roughenSdfShape({
          shape: terraceSdfShape({
            shape: blendSdfShapes({
              shapes: [
                createSdfEllipsoid({ centre: [0, 0.8, -0.4], radii: [3.9, 3.1, 2.9] }),
                createSdfCylinder({ base: [-1.5, 0, -0.9], height: 6.2, radius: 1.9, topRadius: 1.1, rounding: 0.4 }),
                createSdfCylinder({ base: [1.7, 0, -1.2], height: 4.6, radius: 1.7, topRadius: 1, rounding: 0.4 }),
              ],
              softness: 0.8,
            }),
            depth: 0.12,
            pitch: 1.25,
          }),
          depth: 0.16,
          frequency: 0.95,
        }),
        hole: mouth,
      }),
      paint: (point) => {
        const [x, y, z] = point.position;
        if (mouth.measure(x, y, z) > -0.06 && mouth.measure(x, y, z) < 0.06) {
          return z > 1 ? 0x6b4a36 : 0x3a2622;
        }
        return paintRock(point);
      },
      spacing: 0.07,
    },
    {
      shape: roughenSdfShape({ shape: slab, depth: 0.03, frequency: 3 }),
      paint: ({ position: [x, y], normal }) => {
        if (normal[2] < 0.6) {
          return 0x8b8378;
        }
        const mark = getDeviceMark(x - TABLET[0], y - TABLET[1] - 0.15);
        return mark === "screen" ? digitalPalette.data[0] : mark === "line" ? 0x5b544c : 0xa79e90;
      },
      spacing: 0.042,
    },
    {
      shape: createSdfBox({
        centre: [TABLET[0], TABLET[1] + 0.21, TABLET[2] + 0.2],
        half: [0.19, 0.19, 0.03],
      }),
      paint: digitalPalette.data[0],
      spacing: 0.036,
      kind: SplatKind.BLINK.value,
    },
  ];
}
