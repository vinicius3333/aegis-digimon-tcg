import { getSplatNoise } from "@/career/journey/trail/bake/getSplatNoise";
import { createTonePainter } from "@/career/journey/trail/bake/scenery/createTonePainter";
import { propPalette } from "@/career/journey/trail/bake/scenery/propPalette";
import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import { createSdfEllipsoid } from "@/career/journey/trail/bake/sdf/createSdfEllipsoid";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import { roughenSdfShape } from "@/career/journey/trail/bake/sdf/roughenSdfShape";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const SWAY = 0.008;
const CROWNS = [
  { x: 0.05, z: 0, lift: 1, size: 0.72 },
  { x: -0.55, z: 0.15, lift: 0.86, size: 0.5 },
  { x: 0.58, z: -0.1, lift: 0.88, size: 0.48 },
  { x: 0.1, z: 0.5, lift: 0.84, size: 0.42 },
] as const;

type Params = { height: number; radius: number; lean: number; phase: number };

export function buildAcaciaParts({ height, radius, lean, phase }: Params): SplatPart[] {
  const fork: TrailVector = [lean * 0.55, height * 0.52, 0];
  const crowns = CROWNS.map(({ x, z, lift, size }) => {
    const centre: TrailVector = [lean + x * radius, height * lift, z * radius];
    return { centre, reach: size * radius };
  });
  const [body, shade, light, under] = propPalette.dryLeaf;
  const sway: SplatPart["sway"] = (position) => SWAY * Math.max(0, position[1]);
  return [
    {
      shape: joinSdfShapes([
        createSdfCapsule({ from: [0, -0.3, 0], to: fork, radius: height * 0.055, endRadius: height * 0.036 }),
        ...crowns.map(({ centre }) =>
          createSdfCapsule({ from: fork, to: centre, radius: height * 0.032, endRadius: height * 0.014 }),
        ),
      ]),
      paint: createTonePainter({ tones: propPalette.bark, frequency: 3 }),
      spacing: 0.075,
      sway,
      phase,
    },
    ...crowns.map(({ centre, reach }): SplatPart => ({
      shape: roughenSdfShape({
        shape: createSdfEllipsoid({ centre, radii: [reach, height * 0.075, reach * 0.9] }),
        depth: 0.1,
        frequency: 1.7,
      }),
      paint: ({ position, normal }) => {
        if (normal[1] < -0.2) {
          return under;
        }
        const noise = getSplatNoise({ x: position[0] * 1.6, y: position[1] * 1.6, z: position[2] * 1.6 });
        if (noise > 0.62 && normal[1] > 0.5) {
          return light;
        }
        return noise < 0.32 ? shade : body;
      },
      spacing: 0.095,
      sway,
      phase,
    })),
  ];
}
