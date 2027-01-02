import { expect, it } from "vitest";
import { bakeSurfaces } from "@/career/journey/trail/bake/bakeSurfaces";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { simplifySurface } from "@/career/journey/trail/bake/simplifySurface";

it("gives each side of a box its own flat light and few points", () => {
  const [surface] = bakeSurfaces({
    parts: [{ shape: createSdfBox({ centre: [0.01, 0.02, 0.03], half: [0.5, 0.4, 0.3] }), paint: 0, spacing: 0.1 }],
    lamps: [],
  });
  const { splats } = simplifySurface(surface!);
  expect(splats.length).toBeLessThan(surface!.splats.length * 0.5);
  for (const { normal } of splats) {
    expect(Math.max(...normal.map(Math.abs))).toBeGreaterThan(0.97);
  }
});
