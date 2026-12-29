import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

type Params = { at: TrailVector; turn: number };

export function createPlacePoint({ at, turn }: Params): (point: TrailVector) => TrailVector {
  const cosine = Math.cos(turn);
  const sine = Math.sin(turn);
  return ([x, y, z]) => [at[0] + cosine * x + sine * z, at[1] + y, at[2] - sine * x + cosine * z];
}
