import { growSdfBounds } from "@/career/journey/trail/bake/sdf/growSdfBounds";
import { isSdfBoundsBeyond } from "@/career/journey/trail/bake/sdf/isSdfBoundsBeyond";
import { mergeSdfBounds } from "@/career/journey/trail/bake/sdf/mergeSdfBounds";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const CELL = 1;
const REACH = 1;

export type SceneDistance = {
  measure: (x: number, y: number, z: number) => number;
  findPartsNear: (position: TrailVector) => readonly SplatPart[];
};

export function createSceneDistance(parts: readonly SplatPart[]): SceneDistance {
  const bounds = growSdfBounds({ bounds: mergeSdfBounds(parts.map((part) => part.shape.bounds)), margin: REACH });
  const columns = Math.ceil((bounds.high[0] - bounds.low[0]) / CELL);
  const rows = Math.ceil((bounds.high[1] - bounds.low[1]) / CELL);
  const layers = Math.ceil((bounds.high[2] - bounds.low[2]) / CELL);
  const cells = new Map<number, SplatPart[]>();
  const none: readonly SplatPart[] = [];

  function getCell(value: number, axis: 0 | 1 | 2, limit: number): number {
    return Math.min(limit - 1, Math.max(0, Math.floor((value - bounds.low[axis]) / CELL)));
  }

  for (const part of parts) {
    const { low, high } = growSdfBounds({ bounds: part.shape.bounds, margin: REACH });
    for (let layer = getCell(low[2], 2, layers); layer <= getCell(high[2], 2, layers); layer += 1) {
      for (let row = getCell(low[1], 1, rows); row <= getCell(high[1], 1, rows); row += 1) {
        for (let column = getCell(low[0], 0, columns); column <= getCell(high[0], 0, columns); column += 1) {
          const key = column + columns * (row + rows * layer);
          const cell = cells.get(key);
          if (cell) {
            cell.push(part);
          } else {
            cells.set(key, [part]);
          }
        }
      }
    }
  }

  function findCell(x: number, y: number, z: number): readonly SplatPart[] {
    const column = Math.floor((x - bounds.low[0]) / CELL);
    const row = Math.floor((y - bounds.low[1]) / CELL);
    const layer = Math.floor((z - bounds.low[2]) / CELL);
    if (column < 0 || row < 0 || layer < 0 || column >= columns || row >= rows || layer >= layers) {
      return none;
    }
    return cells.get(column + columns * (row + rows * layer)) ?? none;
  }

  return {
    measure: (x, y, z) => {
      let nearest = REACH;
      for (const part of findCell(x, y, z)) {
        if (!isSdfBoundsBeyond({ bounds: part.shape.bounds, x, y, z, reach: nearest })) {
          nearest = Math.min(nearest, part.shape.measure(x, y, z));
        }
      }
      return nearest;
    },
    findPartsNear: (position) => findCell(...position),
  };
}
