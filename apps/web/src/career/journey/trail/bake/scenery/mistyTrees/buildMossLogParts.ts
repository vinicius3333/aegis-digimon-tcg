import { getSplatNoise } from "@/career/journey/trail/bake/getSplatNoise";
import { mistyPalette } from "@/career/journey/trail/bake/scenery/mistyTrees/mistyPalette";
import { carveSdfShape } from "@/career/journey/trail/bake/sdf/carveSdfShape";
import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import { roughenSdfShape } from "@/career/journey/trail/bake/sdf/roughenSdfShape";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";

const HALF_LENGTH = 2.3;
const RADIUS = 0.72;
const HEART = 0xc7ad83;

export function buildMossLogParts(): SplatPart[] {
  const body = joinSdfShapes([
    createSdfCapsule({ from: [-HALF_LENGTH, 0.5, 0], to: [HALF_LENGTH, 0.42, 0], radius: RADIUS, endRadius: 0.6 }),
    createSdfCapsule({ from: [0.7, 0.9, 0], to: [1.2, 1.75, -0.3], radius: 0.2, endRadius: 0.12 }),
  ]);
  const cut = {
    measure: (x: number) => HALF_LENGTH - 0.25 - Math.abs(x),
    bounds: body.bounds,
  };
  return [
    {
      shape: roughenSdfShape({ shape: carveSdfShape({ body, hole: cut }), depth: 0.05, frequency: 1.8 }),
      paint: ({ position: [x, y, z], normal }) => {
        if (Math.abs(normal[0]) > 0.75) {
          const ring = Math.hypot(y - 0.48, z) * 5;
          return ring - Math.floor(ring) < 0.3 ? mistyPalette.bark[2] : HEART;
        }
        const patch = getSplatNoise({ x: x * 1.2, y: 3, z: z * 1.2 });
        if (normal[1] > 0.3 + patch * 0.5) {
          return patch > 0.55 ? mistyPalette.moss[0] : mistyPalette.moss[1];
        }
        return getSplatNoise({ x: x * 0.6, y: y * 7, z: z * 7 }) > 0.6 ? mistyPalette.bark[1] : mistyPalette.bark[0];
      },
      spacing: 0.052,
    },
  ];
}
