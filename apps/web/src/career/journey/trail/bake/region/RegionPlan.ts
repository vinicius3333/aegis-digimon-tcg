import type { RegionGround } from "@/career/journey/trail/bake/region/RegionGround";
import type { RegionLook } from "@/career/journey/trail/bake/region/RegionLook";
import type { SplatLamp, SplatMotes, SplatPainter, SplatPart } from "@/career/journey/trail/bake/SplatPart";
import type { TrailRegionReach } from "@/career/journey/trail/getTrailRegionReach";
import type { SplatFade, SplatPlacement } from "@/career/journey/trail/splat/SplatCloud";
import type { SplatMotion } from "@/career/journey/trail/splat/SplatMotion";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";
import type { TrailStop } from "@/career/journey/trail/TrailLayout";

export type RegionPoint = readonly [x: number, along: number];

export type RegionClearing = { from: RegionPoint; to: RegionPoint; radius: number; lift?: number };

export type RegionSite = {
  origin: number;
  reach: TrailRegionReach;
  random: () => number;
  ground: RegionGround;
  stops: readonly TrailStop[];
  paintRock: SplatPainter;
  getSpot: (point: RegionPoint) => TrailVector;
  drop: (point: RegionPoint) => TrailVector;
};

export type RegionScenery = {
  parts: readonly SplatPart[];
  lamps?: readonly SplatLamp[];
  motes?: readonly SplatMotes[];
  placements?: readonly SplatPlacement[];
  motions?: readonly SplatMotion[];
  fade?: SplatFade;
};

export type GroundPainter = (point: { x: number; along: number }) => number | undefined;

export type RegionPlan = {
  look: RegionLook;
  relief?: number;
  sideRise?: number;
  tufts?: number;
  pebbles?: number;
  clearings: readonly RegionClearing[];
  paintGround?: GroundPainter;
  buildTerrain: (site: RegionSite) => readonly SplatPart[];
  buildScenery: (site: RegionSite) => RegionScenery;
};
