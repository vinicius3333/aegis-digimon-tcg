import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import { createSdfEllipsoid } from "@/career/journey/trail/bake/sdf/createSdfEllipsoid";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const STEM = 0xe9e6cf;
const GILLS = 0xb7bda6;
const SPOTS = 9;

const CLUSTER = [
  { x: 0, z: 0, tall: 1.25, wide: 0.72 },
  { x: -0.72, z: 0.32, tall: 0.72, wide: 0.44 },
  { x: 0.62, z: 0.42, tall: 0.5, wide: 0.34 },
] as const;

type Params = { at: TrailVector; size: number; tones: readonly [number, number, number] };

export function buildMushroomParts({ at: [atX, atY, atZ], size, tones }: Params): SplatPart[] {
  const caps = CLUSTER.map(({ x, z, tall, wide }) => ({
    centre: [atX + x * size, atY + tall * size, atZ + z * size] as TrailVector,
    radius: wide * size,
  }));
  return [
    {
      shape: joinSdfShapes(
        caps.map(({ centre: [x, y, z], radius }) =>
          createSdfCapsule({ from: [x, atY - 0.2, z], to: [x, y, z], radius: radius * 0.3, endRadius: radius * 0.2 }),
        ),
      ),
      paint: STEM,
      spacing: 0.045,
    },
    ...caps.map(({ centre, radius }): SplatPart => {
      const dome = createSdfEllipsoid({ centre, radii: [radius, radius * 0.72, radius] });
      return {
        shape: {
          measure: (x, y, z) => Math.max(dome.measure(x, y, z), centre[1] - y),
          bounds: { low: [dome.bounds.low[0], centre[1], dome.bounds.low[2]], high: dome.bounds.high },
        },
        paint: ({ position: [x, y, z], normal }) => {
          if (normal[1] < -0.5) {
            return GILLS;
          }
          const turn = Math.atan2(z - centre[2], x - centre[0]) * (SPOTS / Math.PI / 2);
          const rise = (y - centre[1]) / radius;
          if (Math.abs(turn - Math.round(turn)) < 0.17 && Math.abs(rise - 0.34 - (Math.round(turn) % 2) * 0.2) < 0.09) {
            return tones[1];
          }
          return rise < 0.14 ? tones[2] : tones[0];
        },
        spacing: 0.045,
        kind: SplatKind.GLOW.value,
      };
    }),
  ];
}
