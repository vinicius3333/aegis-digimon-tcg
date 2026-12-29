import { getSplatNoise } from "@/career/journey/trail/bake/getSplatNoise";
import { createTonePainter } from "@/career/journey/trail/bake/scenery/createTonePainter";
import { propPalette } from "@/career/journey/trail/bake/scenery/propPalette";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { growSdfBounds } from "@/career/journey/trail/bake/sdf/growSdfBounds";
import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";

const SPACING = 0.15;
const SWAY = 0.009;

type Params = { height: number; radius: number; tiers: number; phase: number; isSnowy: boolean };

type TierParams = { base: number; height: number; radius: number; phase: number };

function createTier({ base, height, radius, phase }: TierParams): SdfShape {
  const cone = createSdfCylinder({ base: [0, base, 0], height, radius, topRadius: radius * 0.16, rounding: 0.05 });
  return {
    measure: (x, y, z) => {
      const turn = Math.atan2(z, x);
      const droop = Math.abs(Math.sin(turn * 4.5 + phase)) * 0.2 * (Math.hypot(x, z) / radius);
      return cone.measure(x, y + droop, z) * 0.8 + 0.05 * Math.sin(turn * 9 + phase * 2);
    },
    bounds: growSdfBounds({ bounds: cone.bounds, margin: 0.24 }),
  };
}

export function buildPineParts({ height, radius, tiers, phase, isSnowy }: Params): SplatPart[] {
  const trunk = height * 0.2;
  const step = (height - trunk) / (tiers + 0.45);
  const sway: SplatPart["sway"] = (position) => SWAY * position[1];
  const [body, shade, light, under] = isSnowy ? propPalette.snowLeaf : propPalette.leaf;
  const parts: SplatPart[] = [
    {
      shape: createSdfCylinder({ base: [0, -0.3, 0], height: trunk + 0.9, radius: height * 0.055 }),
      paint: createTonePainter({ tones: propPalette.bark, frequency: 4 }),
      spacing: SPACING,
    },
  ];
  for (let tier = 0; tier < tiers; tier += 1) {
    const base = trunk + tier * step;
    const spread = radius * (1 - (tier / tiers) * 0.72);
    const tall = step * 1.5;
    parts.push({
      shape: createTier({ base, height: tall, radius: spread, phase: phase + tier * 1.9 }),
      paint: ({ position, normal }) => {
        if (normal[1] < -0.2) {
          return under;
        }
        const outward = Math.hypot(position[0], position[2]) / spread;
        const noise = getSplatNoise({ x: position[0] * 2.2, y: position[1] * 2.2 + phase, z: position[2] * 2.2 });
        if (outward > (isSnowy ? 0.34 : 0.76) && noise > 0.34) {
          return light;
        }
        return outward < 0.42 || noise < 0.3 ? shade : body;
      },
      spacing: SPACING,
      sway,
      phase,
    });
  }
  return parts;
}
