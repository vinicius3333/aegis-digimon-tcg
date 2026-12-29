import { expect, it } from "vitest";
import { buildShapeMesh } from "@/career/journey/trail/bake/buildShapeMesh";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

it("closes a sphere with faces that all face outward", () => {
  const { points, faces } = buildShapeMesh({
    shape: createSdfSphere({ centre: [1, 2, 3], radius: 0.5 }),
    spacing: 0.1,
  });
  for (const { position } of points) {
    expect(Math.hypot(position[0] - 1, position[1] - 2, position[2] - 3)).toBeCloseTo(0.5, 2);
  }
  const sides = new Map<string, number>();
  for (let first = 0; first < faces.length; first += 3) {
    const face = faces.slice(first, first + 3);
    const [a, b, c] = face.map((index): TrailVector => points[index]!.position);
    const along = [b![0] - a![0], b![1] - a![1], b![2] - a![2]] as const;
    const across = [c![0] - a![0], c![1] - a![1], c![2] - a![2]] as const;
    const outward =
      (along[1] * across[2] - along[2] * across[1]) * (a![0] - 1) +
      (along[2] * across[0] - along[0] * across[2]) * (a![1] - 2) +
      (along[0] * across[1] - along[1] * across[0]) * (a![2] - 3);
    expect(outward).toBeGreaterThan(0);
    face.forEach((from, index) => {
      const side = [from, face[(index + 1) % 3]!].sort((left, right) => left - right).join();
      sides.set(side, (sides.get(side) ?? 0) + 1);
    });
  }
  expect([...new Set(sides.values())]).toEqual([2]);
});
