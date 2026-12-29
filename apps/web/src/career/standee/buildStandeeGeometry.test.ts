import { describe, expect, it } from "vitest";
import { buildStandeeGeometry } from "@/career/standee/buildStandeeGeometry";
import { standeePart } from "@/career/standee/standeePart";
import type { StandeeShape } from "@/career/standee/StandeeShape";
import standeeShapes from "@/career/standee/standeeShapes.json";

describe("buildStandeeGeometry", () => {
  it.each(Object.entries<StandeeShape>(standeeShapes))("stands %s on its base, one unit tall", (_, shape) => {
    const geometry = buildStandeeGeometry({ shape, lean: 0 });
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox!;
    expect(min.y).toBeGreaterThanOrEqual(0);
    expect(max.y).toBeGreaterThan(0.85);
    expect(max.y).toBeLessThan(1.05);
  });

  it("gives a showcase standee a thicker edge", () => {
    const [usual, showcase] = [false, true].map((isShowcase) => {
      const outline = "32 0 32 10 -32 10 -32 0";
      const shape = { left: -32, bottom: 0, width: 64, height: 10, outline };
      const geometry = buildStandeeGeometry({ shape, lean: 0, isShowcase });
      const [position, part] = ["position", "part"].map((name) => geometry.getAttribute(name)!);
      const depths = Array.from({ length: part!.count }, (_, index) => index)
        .filter((index) => part!.getX(index) === standeePart.edge)
        .map((index) => position!.getZ(index));
      return Math.max(...depths) - Math.min(...depths);
    });
    expect(showcase).toBeGreaterThan(usual! * 1.5);
  });

  it("draws the parts from the ground up so the art lands on top", () => {
    const parts = Array.from(
      buildStandeeGeometry({ shape: standeeShapes.agumon, lean: 0.1 }).getAttribute("part").array,
    );
    expect(parts).toEqual([...parts].sort((first, second) => first - second));
    expect(new Set(parts)).toEqual(new Set(Object.values(standeePart)));
  });

  it.each(["32 0 32 10 -32 10 -32 0", "-32 0 -32 10 32 10 32 0"])(
    "faces the acrylic edge outward when the outline reads %s",
    (outline) => {
      const shape = { left: -32, bottom: 0, width: 64, height: 10, outline };
      const geometry = buildStandeeGeometry({ shape, lean: 0 });
      const [position, normal, part] = ["position", "normal", "part"].map((name) => geometry.getAttribute(name)!);
      const sides = Array.from({ length: part!.count }, (_, index) => index).filter(
        (index) => part!.getX(index) === standeePart.edge && normal!.getX(index) !== 0,
      );
      expect(sides.length).toBeGreaterThan(0);
      expect(sides.every((index) => position!.getX(index) * normal!.getX(index) > 0)).toBe(true);
    },
  );
});
