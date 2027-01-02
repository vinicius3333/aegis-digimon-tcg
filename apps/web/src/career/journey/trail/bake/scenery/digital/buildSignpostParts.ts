import { createWoodPainter } from "@/career/journey/trail/bake/scenery/createWoodPainter";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import { turnSdfShape } from "@/career/journey/trail/bake/sdf/turnSdfShape";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";

type Board = { level: number; turn: number; length: number };

type Params = { height: number; boards: readonly Board[] };

export function buildSignpostParts({ height, boards }: Params): SplatPart[] {
  return [
    {
      shape: createSdfCapsule({ from: [0, -0.3, 0], to: [0.12, height, 0], radius: 0.12, endRadius: 0.09 }),
      paint: createWoodPainter("y"),
      spacing: 0.042,
    },
    ...boards.map(({ level, turn, length }): SplatPart => {
      const plank = createSdfBox({ centre: [length * 0.42, level, 0.14], half: [length * 0.6, 0.23, 0.05] });
      const tip = length * 1.02;
      const shape = {
        measure: (x: number, y: number, z: number) =>
          Math.max(plank.measure(x, y, z), (x - tip + Math.abs(y - level) * 1.2) * 0.64),
        bounds: plank.bounds,
      };
      return {
        shape: turnSdfShape({ shape, axis: "y", angle: turn, pivot: [0, level, 0] }),
        paint: ({ position: [x, y, z] }) => {
          const along = x * Math.cos(turn) - z * Math.sin(turn);
          const isInk = Math.abs(y - level) < 0.09 && along > 0.1 && along < length * 0.72;
          return isInk && Math.abs(along * 4.4 - Math.round(along * 4.4)) < 0.3 ? 0x4a3a34 : 0xe9d9b0;
        },
        spacing: 0.036,
      };
    }),
  ];
}
