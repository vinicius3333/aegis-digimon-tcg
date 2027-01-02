import { describe, expect, it } from "vitest";
import { carveSdfShape } from "@/career/journey/trail/bake/sdf/carveSdfShape";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import { shiftSdfShape } from "@/career/journey/trail/bake/sdf/shiftSdfShape";
import { turnSdfShape } from "@/career/journey/trail/bake/sdf/turnSdfShape";

const box = createSdfBox({ centre: [0, 0, 0], half: [1, 2, 3] });

describe("SDF shapes", () => {
  it("measures the distance to a box from outside and inside", () => {
    expect(box.measure(4, 0, 0)).toBeCloseTo(3);
    expect(box.measure(4, 6, 0)).toBeCloseTo(5);
    expect(box.measure(0, 0, 0)).toBeCloseTo(-1);
  });

  it("measures the distance to a sphere and a capsule", () => {
    expect(createSdfSphere({ centre: [1, 0, 0], radius: 0.5 }).measure(3, 0, 0)).toBeCloseTo(1.5);
    const capsule = createSdfCapsule({ from: [0, 0, 0], to: [0, 4, 0], radius: 0.5 });
    expect(capsule.measure(2, 2, 0)).toBeCloseTo(1.5);
    expect(capsule.measure(0, 6, 0)).toBeCloseTo(1.5);
  });

  it("joins shapes and carves a hole", () => {
    const far = createSdfSphere({ centre: [10, 0, 0], radius: 1 });
    expect(joinSdfShapes([box, far]).measure(8, 0, 0)).toBeCloseTo(1);
    const carved = carveSdfShape({ body: box, hole: createSdfSphere({ centre: [0, 0, 0], radius: 0.5 }) });
    expect(carved.measure(0, 0, 0)).toBeCloseTo(0.5);
  });

  it("moves the bounds together with a turned and shifted shape", () => {
    const placed = shiftSdfShape({
      shape: turnSdfShape({ shape: box, axis: "y", angle: Math.PI / 2, pivot: [0, 0, 0] }),
      by: [10, 0, 0],
    });
    expect(placed.measure(13, 0, 0)).toBeCloseTo(0);
    expect(placed.bounds.low[0]).toBeCloseTo(7);
    expect(placed.bounds.high[0]).toBeCloseTo(13);
  });
});
