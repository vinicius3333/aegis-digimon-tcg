import { getSplatNoise } from "@/career/journey/trail/bake/getSplatNoise";
import { calmScenery } from "@/career/journey/trail/bake/region/calmScenery";
import { getRamp } from "@/career/journey/trail/bake/region/getRamp";
import { getTrailEdgeDistance } from "@/career/journey/trail/bake/region/getTrailEdgeDistance";
import type { RegionGround } from "@/career/journey/trail/bake/region/RegionGround";
import type { RegionPlan } from "@/career/journey/trail/bake/region/RegionPlan";
import { getTrailPoint } from "@/career/journey/trail/getTrailPoint";
import type { TrailRegionReach } from "@/career/journey/trail/getTrailRegionReach";

const CELL = 0.1;
const HALF_WIDTH = 38;
const MARGIN = 2;
const SEAM = 3.5;
const TRAIL_HALF_WIDTH = 1.15;
const NEUTRAL_RISE = 0.055;
const SIDE_START = 9;
const CLEARING_RAMP = 1.8;
const BORDER_SHIFT = 1.4;
const BORDER_SWEEP = 3;
const FARTHEST_GAP = 9;

type Params = { plan: RegionPlan; reach: TrailRegionReach; origin: number; isFirst: boolean; isLast: boolean };

type HeightParams = { x: number; distance: number; gap: number };

export function createRegionGround({ plan, reach, origin, isFirst, isLast }: Params): RegionGround {
  const relief = plan.relief ?? calmScenery.relief;
  const sideRise = plan.sideRise ?? NEUTRAL_RISE;

  function flattenClearings({ x, distance, height }: { x: number; distance: number; height: number }): number {
    return plan.clearings.reduce((level, { from, to, radius, lift = 0 }) => {
      const start = from[1] + origin;
      const alongX = to[0] - from[0];
      const alongDistance = to[1] - from[1];
      const length = alongX ** 2 + alongDistance ** 2 || 1;
      const nearest = Math.min(1, Math.max(0, ((x - from[0]) * alongX + (distance - start) * alongDistance) / length));
      const gap = Math.hypot(x - from[0] - alongX * nearest, distance - start - alongDistance * nearest);
      const floor = getTrailPoint({ distance: start + alongDistance / 2 }).y + lift;
      return floor + (level - floor) * getRamp({ from: radius, to: radius + CLEARING_RAMP, value: gap });
    }, height);
  }

  function getSeam(distance: number): number {
    const near = isFirst ? 1 : getRamp({ from: reach.start, to: reach.start + SEAM, value: distance });
    const far = isLast ? 1 : getRamp({ from: reach.end, to: reach.end - SEAM, value: distance });
    return Math.min(near, far);
  }

  function computeHeight({ x, distance, gap }: HeightParams): number {
    const centre = getTrailPoint({ distance }).y;
    const away = getRamp({ from: TRAIL_HALF_WIDTH + 0.2, to: 5, value: gap });
    const side = Math.max(0, Math.abs(x) - SIDE_START);
    const roll = getSplatNoise({ x: x * 0.17, y: 7, z: distance * 0.17 }) - 0.4;
    const lumps = (getSplatNoise({ x: x * 0.7, y: 2, z: distance * 0.7 }) - 0.4) * calmScenery.lumps;
    const grain = getSplatNoise({ x: x * 2.6, y: 5, z: distance * 2.6 }) * calmScenery.grain;
    const lip = 0.08 * getRamp({ from: TRAIL_HALF_WIDTH - 0.05, to: TRAIL_HALF_WIDTH + 0.18, value: gap });
    const shared = centre - 0.1 + lip + grain + away * lumps;
    const neutral = shared + away * roll * calmScenery.relief + side * NEUTRAL_RISE;
    const own = flattenClearings({ x, distance, height: shared + away * roll * relief + side * sideRise });
    return neutral + (own - neutral) * getSeam(distance);
  }

  const columns = Math.ceil((HALF_WIDTH * 2) / CELL) + 1;
  const start = reach.start - MARGIN;
  const rows = Math.ceil((reach.end - start + MARGIN) / CELL) + 1;
  const heights = new Float32Array(columns * rows);
  const gaps = new Float32Array(columns * rows);
  for (let row = 0; row < rows; row += 1) {
    const distance = start + row * CELL;
    for (let column = 0; column < columns; column += 1) {
      const x = column * CELL - HALF_WIDTH;
      const gap = Math.abs(x) > FARTHEST_GAP ? FARTHEST_GAP : getTrailEdgeDistance({ x, distance });
      gaps[row * columns + column] = gap;
      heights[row * columns + column] = computeHeight({ x, distance, gap });
    }
  }

  function readGrid(grid: Float32Array, x: number, distance: number): number {
    const across = Math.min(columns - 1.001, Math.max(0, (x + HALF_WIDTH) / CELL));
    const along = Math.min(rows - 1.001, Math.max(0, (distance - start) / CELL));
    const column = Math.floor(across);
    const row = Math.floor(along);
    const blendX = across - column;
    const blendY = along - row;
    const at = row * columns + column;
    return (
      (grid[at]! * (1 - blendX) + grid[at + 1]! * blendX) * (1 - blendY) +
      (grid[at + columns]! * (1 - blendX) + grid[at + columns + 1]! * blendX) * blendY
    );
  }

  return {
    getHeight: (x, distance) => readGrid(heights, x, distance),
    getTrailGap: (x, distance) => readGrid(gaps, x, distance),
    isBefore: (x, distance) =>
      !isFirst &&
      distance <
        reach.start +
          BORDER_SHIFT +
          BORDER_SWEEP * (getSplatNoise({ x: x * 0.34, y: 3, z: reach.start }) - 0.5) +
          0.7 * (getSplatNoise({ x: x * 1.7, y: 9, z: distance * 1.7 }) - 0.5),
  };
}
