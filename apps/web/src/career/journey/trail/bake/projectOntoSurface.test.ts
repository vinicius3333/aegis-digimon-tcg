import { describe, expect, it } from "vitest";
import { projectOntoSurface } from "@/career/journey/trail/bake/projectOntoSurface";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";

describe("projectOntoSurface", () => {
  it("lands on the surface with the normal pointing out", () => {
    const { measure } = createSdfSphere({ centre: [0, 0, 0], radius: 2 });
    const point = projectOntoSurface({ measure, start: [2.3, 0.4, -0.2] })!;
    expect(Math.hypot(...point.position)).toBeCloseTo(2, 2);
    point.normal.forEach((value, axis) => expect(value).toBeCloseTo(point.position[axis]! / 2, 2));
  });

  it("gives up when the surface is out of reach", () => {
    expect(projectOntoSurface({ measure: () => 1, start: [0, 0, 0] })).toBeUndefined();
  });
});
