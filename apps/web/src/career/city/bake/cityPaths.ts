import type { CityPoint } from "@/career/city/places/CityLot";

type CityPath = { points: readonly CityPoint[]; halfWidth: number };

const SIDE_WIDTH = 0.72;
const yard: readonly CityPoint[] = [
  [1.6, -13.4],
  [4.7, -15.4],
];
const sides: readonly (readonly CityPoint[])[] = [
  [
    [0, 3.6],
    [4.6, 3.8],
  ],
  [
    [0, -2.6],
    [4, -2.6],
  ],
  [
    [0, -9.6],
    [4.6, -10.2],
  ],
  [
    [4.7, -15.4],
    [5.6, -16],
    [6.7, -17.8],
    [6.5, -24.4],
    [1.8, -25.7],
  ],
];

function mirrorPath(points: readonly CityPoint[]): CityPath[] {
  return [-1, 1].map((side) => ({ points: points.map(([x, z]) => [x * side, z]), halfWidth: SIDE_WIDTH }));
}

export const cityPaths: readonly CityPath[] = [
  {
    points: [
      [0, 60],
      [0, -14.6],
    ],
    halfWidth: 1.2,
  },
  ...[yard, ...sides].flatMap(mirrorPath),
];
