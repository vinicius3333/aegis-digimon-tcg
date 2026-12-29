import { createCircuitPainter } from "@/career/journey/trail/bake/scenery/digital/createCircuitPainter";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const PITCH = 0.92;
const LOWEST_RISE = 0.4;
const FLOATING_RISE = 0.95;
const ROOT = 0.5;
const LIP = 0.035;

type Params = {
  at: TrailVector;
  columns: number;
  rows: number;
  away: 1 | -1;
  tones: { top: number; side: number; trace: number };
  random: () => number;
  bone?: number;
};

export function buildBrokenGroundParts({ at, columns, rows, away, tones, random, bone }: Params): SplatPart[] {
  const boxes = Array.from({ length: columns * rows }, (_, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const apart = column / columns;
    const half = (PITCH / 2) * (1 - apart * 0.35) * (0.86 + random() * 0.14);
    const rise = apart ** 2 * 3.2 * (0.6 + random() * 0.8);
    const isFloating = rise > FLOATING_RISE;
    const root = isFloating ? 0 : ROOT;
    return {
      isFloating,
      shape: createSdfBox({
        centre: [
          at[0] + away * column * PITCH * (1 + apart * 0.35),
          at[1] - half + rise - root / 2,
          at[2] + (row - (rows - 1) / 2) * PITCH * (1 + apart * 0.3) + (random() - 0.5) * apart * 0.5,
        ],
        half: [half, half + root / 2, half],
      }),
      isKept: random() > apart * 0.55 && rise > LOWEST_RISE,
    };
  }).filter((box) => box.isKept);
  function isOnLid([x, y, z]: TrailVector): boolean {
    return boxes.some(
      ({ shape: { bounds } }) =>
        bounds.low.every(
          (edge, axis) => [x, y, z][axis]! > edge - LIP && [x, y, z][axis]! < bounds.high[axis]! + LIP,
        ) && y > bounds.high[1] - LIP,
    );
  }
  const paint = createCircuitPainter({ board: tones.side, trace: tones.trace, pitch: 0.24 });
  return [true, false].flatMap((isFloating): SplatPart[] => {
    const own = boxes.filter((box) => box.isFloating === isFloating);
    return own.length === 0
      ? []
      : [
          {
            shape: joinSdfShapes(own.map(({ shape }) => shape)),
            paint: (point) => (isOnLid(point.position) ? tones.top : paint(point)),
            spacing: 0.052,
            ...(isFloating && bone !== undefined ? { bone } : {}),
          },
        ];
  });
}
