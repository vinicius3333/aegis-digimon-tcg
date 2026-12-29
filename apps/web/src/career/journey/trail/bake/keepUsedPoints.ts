type Params<Point> = { points: readonly Point[]; faces: readonly number[] };

export function keepUsedPoints<Point>({ points, faces }: Params<Point>): { points: Point[]; faces: number[] } {
  const spots = new Int32Array(points.length).fill(-1);
  for (const index of faces) {
    spots[index] = 0;
  }
  const used = points.filter((_, index) => spots[index] === 0);
  let next = 0;
  for (let index = 0; index < spots.length; index += 1) {
    if (spots[index] === 0) {
      spots[index] = next;
      next += 1;
    }
  }
  return { points: used, faces: faces.map((index) => spots[index]!) };
}
