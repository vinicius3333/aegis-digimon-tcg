import type { SurfacePoint } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";

export type BakedSplat = SurfacePoint & {
  color: number;
  openness: number;
  sun: number;
  lamp: number;
  kind: SplatKind;
  bone: number;
  sway: number;
  phase: number;
  isBorder?: boolean;
};
