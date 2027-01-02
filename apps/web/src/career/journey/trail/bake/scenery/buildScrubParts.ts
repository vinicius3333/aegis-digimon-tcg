import { createBladeShape } from "@/career/journey/trail/bake/scenery/createBladeShape";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const FORKS = [
  { from: 0.45, turn: 1.1, reach: 0.26 },
  { from: 0.7, turn: -1.2, reach: 0.2 },
] as const;

type Params = {
  at: TrailVector;
  size: number;
  stems: number;
  tones: readonly [number, number, number];
  thickness: number;
  isForked?: boolean;
  random: () => number;
};

export function buildScrubParts({ at, size, stems, tones, thickness, isForked = false, random }: Params): SplatPart[] {
  const [x, y, z] = at;
  const shapes = Array.from({ length: stems }, (_, index) => {
    const turn = (index / stems) * Math.PI * 2 + random() * 0.6;
    const lean = 0.25 + random() * 0.65;
    const tall = size * (0.65 + random() * 0.45);
    const tip: TrailVector = [x + Math.cos(turn) * lean * size, y + tall, z + Math.sin(turn) * lean * size * 0.8];
    const twigs = FORKS.map((fork) => {
      const from: TrailVector = [x + (tip[0] - x) * fork.from, y + tall * fork.from, z + (tip[2] - z) * fork.from];
      return createBladeShape({
        from,
        to: [
          from[0] + Math.cos(turn + fork.turn) * size * fork.reach,
          from[1] + size * 0.28,
          from[2] + Math.sin(turn + fork.turn) * size * fork.reach,
        ],
        radius: thickness * 0.8,
      });
    });
    return joinSdfShapes([
      createBladeShape({
        from: [x + Math.cos(turn) * thickness, y - 0.08, z + Math.sin(turn) * thickness],
        to: tip,
        radius: thickness,
      }),
      ...(isForked ? twigs : []),
    ]);
  });
  return [
    {
      shape: joinSdfShapes(shapes),
      paint: ({ position }) => {
        const rise = (position[1] - y) / size;
        return rise > 0.5 ? tones[2] : tones[0];
      },
      spacing: 0.039,
      sway: (position) => 0.07 * Math.max(0, position[1] - y),
      phase: random() * 6,
    },
  ];
}
