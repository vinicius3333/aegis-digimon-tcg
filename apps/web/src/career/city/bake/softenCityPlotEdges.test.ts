import { describe, expect, it } from "vitest";
import { softenCityPlotEdges } from "@/career/city/bake/softenCityPlotEdges";
import { cityLots } from "@/career/city/places/cityLots";
import type { BakedSplat } from "@/career/journey/trail/bake/BakedSplat";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";

const { low, high } = cityLots.find(({ id }) => id === "lab")!.plot;
const part = { shape: createSdfBox({ centre: [0, 0, 0], half: [1, 1, 1] }), paint: 0 };

function shadeAt(x: number, z: number, isGround = true): number {
  const splat: BakedSplat = {
    position: [x, 0, z],
    normal: [0, 1, 0],
    color: 0,
    openness: 0.5,
    sun: 0,
    lamp: 0,
    kind: SplatKind.LIT.value,
    bone: 0,
    sway: 0,
    phase: 0,
  };
  const [surface] = softenCityPlotEdges({
    surfaces: [{ part, splats: [splat], faces: [] }],
    ground: isGround ? [part] : [],
  });
  return surface!.splats[0]!.sun;
}

describe("softenCityPlotEdges", () => {
  const middle = (low[1] + high[1]) / 2;

  it("fades a shadow away on both sides of a plot edge", () => {
    expect(shadeAt(high[0] - 0.05, middle)).toBe(1);
    expect(shadeAt(high[0] + 0.05, middle)).toBe(1);
  });

  it("keeps a shadow in the middle of a plot", () => {
    expect(shadeAt((low[0] + high[0]) / 2, middle)).toBe(0);
  });

  it("leaves buildings as they are", () => {
    expect(shadeAt(high[0] - 0.05, middle, false)).toBe(0);
  });
});
