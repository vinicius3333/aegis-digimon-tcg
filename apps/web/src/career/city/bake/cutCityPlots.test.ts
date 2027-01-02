import { describe, expect, it } from "vitest";
import { buildCityGroundParts } from "@/career/city/bake/buildCityGroundParts";
import { buildCityScenery } from "@/career/city/bake/buildCityScenery";
import { cityBuildings } from "@/career/city/bake/cityBuildings";
import { cityPlaza } from "@/career/city/bake/cityPlaza";
import { cutCityPlots } from "@/career/city/bake/cutCityPlots";
import type { CityLot } from "@/career/city/places/CityLot";
import { cityLots } from "@/career/city/places/cityLots";
import type { BakedSplat } from "@/career/journey/trail/bake/BakedSplat";
import type { BakedSurface } from "@/career/journey/trail/bake/BakedSurface";
import { bakeSurfaces } from "@/career/journey/trail/bake/bakeSurfaces";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { createTrailRandom } from "@/career/journey/trail/createTrailRandom";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const plots = cityLots.filter(({ id }) => id in cityBuildings).map(({ plot }) => plot);
const starters = cityLots.find(({ id }) => id === "starters")!.plot;
const crossing = buildCityScenery({ random: createTrailRandom({ seed: 20277 }) }).parts.filter(
  ({ shape: { bounds } }) => plots.some((plot) => isAcross(bounds, plot)),
);

function isAcross(bounds: SplatPart["shape"]["bounds"], { low, high }: CityLot["plot"]): boolean {
  return bounds.high[0] > low[0] && bounds.low[0] < high[0] && bounds.high[2] > low[1] && bounds.low[2] < high[1];
}

function isOver({ shape: { bounds } }: SplatPart, x: number, z: number): boolean {
  return bounds.low[0] <= x && bounds.high[0] >= x && bounds.low[2] <= z && bounds.high[2] >= z;
}

function getMiddleOfOverlap({ shape: { bounds } }: SplatPart): TrailVector {
  const { low, high } = plots.find((plot) => isAcross(bounds, plot))!;
  return [
    (Math.max(bounds.low[0], low[0]) + Math.min(bounds.high[0], high[0])) / 2,
    0,
    (Math.max(bounds.low[2], low[1]) + Math.min(bounds.high[2], high[1])) / 2,
  ];
}

function buildTriangleInPlot(part: SplatPart): BakedSurface {
  const corner: BakedSplat = {
    position: getMiddleOfOverlap(part),
    normal: [0, 1, 0],
    color: 0,
    openness: 1,
    sun: 1,
    lamp: 0,
    kind: SplatKind.LIT.value,
    bone: 0,
    sway: 0,
    phase: 0,
  };
  return { part, splats: [corner, corner, corner], faces: [0, 1, 2] };
}

describe("cutCityPlots", () => {
  it.each([
    { name: "egg pedestal", x: cityPlaza.x, z: cityPlaza.z },
    { name: "Shop stall", x: -3.4, z: -15 },
    { name: "phone booth", x: -4.9, z: -20.8 },
  ])("checks the $name, which crosses the edge of a plot", ({ x, z }) => {
    expect(crossing.filter((part) => isOver(part, x, z)).length).toBeGreaterThan(0);
  });

  it("keeps every shared object whole, because no plot brings a copy of it", () => {
    const surfaces = crossing.map(buildTriangleInPlot);
    expect(cutCityPlots({ surfaces, ground: [] }).every(({ faces }) => faces.length === 3)).toBe(true);
    expect(cutCityPlots({ surfaces, ground: crossing }).some(({ faces }) => faces.length === 0)).toBe(true);
  });

  it("cuts the ground out of a plot, because the plot brings its own", () => {
    const [x, z] = starters.low;
    const ground = buildCityGroundParts({ low: [x - 1, z + 1], high: [x + 1, z + 3], paint: () => 0 });
    const surfaces = bakeSurfaces({ parts: ground, lamps: [] });
    const [outside] = cutCityPlots({ surfaces, ground });
    expect(outside!.faces.length).toBeGreaterThan(0);
    expect(outside!.faces.length).toBeLessThan(surfaces[0]!.faces.length * 0.6);
  });
});
