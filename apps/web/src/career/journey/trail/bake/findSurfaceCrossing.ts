import type { SdfMeasure } from "@/career/journey/trail/bake/sdf/SdfShape";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const STEPS = 6;
const CLOSE_ENOUGH = 0.0004;
const NEAREST_END = 0.01;

type End = { at: TrailVector; distance: number };

type Params = { measure: SdfMeasure; from: End; to: End };

export function findSurfaceCrossing({ measure, from, to }: Params): TrailVector {
  let low = { share: 0, distance: from.distance };
  let high = { share: 1, distance: to.distance };
  let point = from.at;
  for (let step = 0; step < STEPS; step += 1) {
    const guess = low.share + ((high.share - low.share) * low.distance) / (low.distance - high.distance);
    const share = Math.min(
      1 - NEAREST_END,
      Math.max(NEAREST_END, step % 3 === 2 ? (low.share + high.share) / 2 : guess),
    );
    point = [
      from.at[0] + (to.at[0] - from.at[0]) * share,
      from.at[1] + (to.at[1] - from.at[1]) * share,
      from.at[2] + (to.at[2] - from.at[2]) * share,
    ];
    const distance = measure(...point);
    if (Math.abs(distance) < CLOSE_ENOUGH) {
      break;
    }
    if (distance < 0 === low.distance < 0) {
      low = { share, distance };
    } else {
      high = { share, distance };
    }
  }
  return point;
}
