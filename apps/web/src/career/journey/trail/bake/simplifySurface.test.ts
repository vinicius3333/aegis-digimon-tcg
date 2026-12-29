import { expect, it } from "vitest";
import type { BakedSurface } from "@/career/journey/trail/bake/BakedSurface";
import { bakeSurfaces } from "@/career/journey/trail/bake/bakeSurfaces";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { simplifySurface } from "@/career/journey/trail/bake/simplifySurface";

const RED = 0xff0000;
const BLUE = 0x0000ff;

function getVolume({ splats, faces }: BakedSurface): number {
  let volume = 0;
  for (let first = 0; first < faces.length; first += 3) {
    const [a, b, c] = faces.slice(first, first + 3).map((index) => splats[index]!.position);
    volume +=
      (a![0] * (b![1] * c![2] - b![2] * c![1]) -
        a![1] * (b![0] * c![2] - b![2] * c![0]) +
        a![2] * (b![0] * c![1] - b![1] * c![0])) /
      6;
  }
  return volume;
}

it("drops points on plain sides and keeps the shape and the colour border", () => {
  const [surface] = bakeSurfaces({
    parts: [
      {
        shape: createSdfBox({ centre: [0, 0, 0], half: [1, 0.5, 0.5] }),
        paint: ({ position }) => (position[0] < 0.1 ? RED : BLUE),
        spacing: 0.1,
      },
    ],
    lamps: [],
  });
  const simple = simplifySurface(surface!);
  expect(simple.splats.length).toBeLessThan(surface!.splats.length * 0.7);
  expect(getVolume(simple)).toBeCloseTo(getVolume(surface!), 1);
  for (const { position, color } of simple.splats) {
    expect(color === RED || color === BLUE || Math.abs(position[0] - 0.1) < 0.1).toBe(true);
  }
});
