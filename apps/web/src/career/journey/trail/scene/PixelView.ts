import type { TrailRegionBlend } from "@/career/journey/trail/getTrailRegionBlend";

export type PixelView = {
  blend: TrailRegionBlend;
  focus: number;
  peak: number;
  getGroundHeight: (distance: number) => number;
};
