import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfBoxFrame } from "@/career/journey/trail/bake/sdf/createSdfBoxFrame";
import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import { turnSdfShape } from "@/career/journey/trail/bake/sdf/turnSdfShape";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

type Params = { at: TrailVector; size: number; turn: number; tones: readonly [number, number, number]; bone?: number };

export function buildDataCubeParts({ at, size, turn, tones, bone }: Params): SplatPart[] {
  const half = size / 2;
  const edge = Math.max(0.022, size * 0.045);
  function tilt(shape: SdfShape): SdfShape {
    return turnSdfShape({
      shape: turnSdfShape({ shape, axis: "x", angle: 0.5, pivot: at }),
      axis: "y",
      angle: turn,
      pivot: at,
    });
  }
  return [
    {
      shape: tilt(createSdfBoxFrame({ centre: at, half, edge })),
      paint: tones[0],
      spacing: edge,
      kind: SplatKind.GLOW.value,
      bone,
    },
    {
      shape: tilt(createSdfBox({ centre: at, half: [half * 0.34, half * 0.34, half * 0.34] })),
      paint: ({ normal }) => (normal[1] > 0.4 ? tones[1] : tones[2]),
      spacing: 0.042,
      kind: SplatKind.GLOW.value,
      bone,
    },
  ];
}
