const GAP = 4;
const WIDEST = 2048;

type Size = { width: number; height: number };

type Packed = { spots: { x: number; y: number }[]; width: number; height: number };

export function packStillSheet(sizes: readonly Size[]): Packed {
  const spots = sizes.map(() => ({ x: 0, y: 0 }));
  const widest = Math.max(WIDEST, ...sizes.map(({ width }) => width));
  const order = sizes.map((_, index) => index).sort((a, b) => sizes[b]!.height - sizes[a]!.height);
  let [x, y, row, reach] = [0, 0, 0, 0];
  for (const index of order) {
    const { width, height } = sizes[index]!;
    if (x > 0 && x + width > widest) {
      y += row + GAP;
      x = 0;
      row = 0;
    }
    spots[index] = { x, y };
    x += width + GAP;
    row = Math.max(row, height);
    reach = Math.max(reach, x - GAP);
  }
  return { spots, width: reach, height: y + row };
}
