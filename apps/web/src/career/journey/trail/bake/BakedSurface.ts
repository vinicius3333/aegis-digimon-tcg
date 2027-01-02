import type { BakedSplat } from "@/career/journey/trail/bake/BakedSplat";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";

export type BakedSurface = {
  part: SplatPart;
  splats: readonly BakedSplat[];
  faces: readonly number[];
  tones?: readonly number[];
};
