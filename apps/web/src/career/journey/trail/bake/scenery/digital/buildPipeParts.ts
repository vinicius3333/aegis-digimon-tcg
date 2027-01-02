import { createCollarShape } from "@/career/journey/trail/bake/scenery/digital/createCollarShape";
import { createSdfPath } from "@/career/journey/trail/bake/sdf/createSdfPath";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const COLLAR = { away: 0.95, wide: 1.24, half: 0.17 } as const;

type Params = {
  points: readonly TrailVector[];
  radius: number;
  tones: readonly [number, number, number];
  spacing?: number;
  bone?: number;
};

export function buildPipeParts({ points, radius, tones, spacing = 0.055, bone }: Params): SplatPart[] {
  const collars = points.flatMap((point, index) =>
    [points[index - 1], points[index + 1]].flatMap((beside) => {
      if (!beside) {
        return [];
      }
      const length = Math.hypot(...point.map((value, axis) => value - beside[axis]!));
      const isEnd = index === 0 || index === points.length - 1;
      const share = isEnd ? 0 : (radius * COLLAR.away) / length;
      const [x, y, z] = point.map((value, axis) => value + (beside[axis]! - value) * share);
      return [
        createCollarShape({
          centre: [x!, y!, z!],
          towards: beside,
          radius: radius * COLLAR.wide,
          half: radius * COLLAR.half,
        }),
      ];
    }),
  );
  return [
    {
      shape: createSdfPath({ points, radius }),
      paint: ({ normal }) => (normal[1] > 0.45 ? tones[2] : normal[1] < -0.3 ? tones[1] : tones[0]),
      spacing,
      bone,
    },
    {
      shape: joinSdfShapes(collars),
      paint: ({ normal }) => (normal[1] > 0.45 ? tones[0] : tones[1]),
      spacing: spacing * 0.8,
      bone,
    },
  ];
}
