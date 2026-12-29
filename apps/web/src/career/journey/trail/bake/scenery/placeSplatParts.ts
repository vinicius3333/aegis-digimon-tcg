import { shiftSdfShape } from "@/career/journey/trail/bake/sdf/shiftSdfShape";
import { turnSdfShape } from "@/career/journey/trail/bake/sdf/turnSdfShape";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

type Params = { parts: readonly SplatPart[]; turn: number; at: TrailVector };

export function placeSplatParts({ parts, turn, at }: Params): SplatPart[] {
  const cosine = Math.cos(turn);
  const sine = Math.sin(turn);
  function turnBack([x, y, z]: TrailVector): TrailVector {
    return [cosine * x - sine * z, y, cosine * z + sine * x];
  }
  function toOwnSpace([x, y, z]: TrailVector): TrailVector {
    return turnBack([x - at[0], y - at[1], z - at[2]]);
  }
  return parts.map(({ shape, paint, sway, ...rest }) => ({
    ...rest,
    shape: shiftSdfShape({ shape: turnSdfShape({ shape, axis: "y", angle: turn, pivot: [0, 0, 0] }), by: at }),
    paint:
      typeof paint === "number"
        ? paint
        : ({ position, normal }) => paint({ position: toOwnSpace(position), normal: turnBack(normal) }),
    sway: sway && ((position) => sway(toOwnSpace(position))),
  }));
}
