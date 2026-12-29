import { expect, it } from "vitest";
import { buildShapeMesh } from "@/career/journey/trail/bake/buildShapeMesh";
import { findSharpPoint } from "@/career/journey/trail/bake/findSharpPoint";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";

it("puts the points beside an edge of a box on that edge", () => {
  const { points } = buildShapeMesh({
    shape: createSdfBox({ centre: [0.013, 0.021, 0.007], half: [0.5, 0.3, 0.4] }),
    spacing: 0.1,
  });
  const distances = points
    .map(({ position: [x, y, z] }) => [0.5 - Math.abs(x - 0.013), 0.3 - Math.abs(y - 0.021), 0.4 - Math.abs(z - 0.007)])
    .map((gaps) => gaps.sort((left, right) => left - right)[1]!);
  expect(distances.filter((gap) => gap < 0.03 && gap > 0.004)).toEqual([]);
});

it("leaves a smooth surface alone", () => {
  const { measure } = createSdfSphere({ centre: [0, 0, 0], radius: 1 });
  const crossings = [
    [1, 0, 0],
    [0.998, 0.05, 0],
    [0.998, 0, 0.05],
  ] as const;
  expect(findSharpPoint({ measure, crossings, spacing: 0.05 })).toBeUndefined();
});
