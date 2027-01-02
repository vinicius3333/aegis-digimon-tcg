import { Box3, type Frustum } from "three";
import type { SplatGroup } from "@/career/journey/trail/splat/SplatCloud";

const MARGIN = 1;
const MOVING_REACH = 5;

export type SplatRange = { first: number; count: number };

type Params = { groups: readonly SplatGroup[]; frustum: Frustum };

const box = new Box3();

export function getVisibleSplatRanges({ groups, frustum }: Params): SplatRange[] {
  const ranges: SplatRange[] = [];
  groups.forEach(({ first, count, low, high }, index) => {
    box.min.set(...low);
    box.max.set(...high);
    box.expandByScalar(index === groups.length - 1 ? MOVING_REACH : MARGIN);
    if (!frustum.intersectsBox(box)) {
      return;
    }
    const last = ranges.at(-1);
    if (last && last.first + last.count === first) {
      last.count += count;
    } else {
      ranges.push({ first, count });
    }
  });
  return ranges;
}
