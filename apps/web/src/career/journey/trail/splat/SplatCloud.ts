import type { SplatMotion } from "@/career/journey/trail/splat/SplatMotion";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

export type SplatPlacement = { model: string; position: TrailVector; scale: number };

export type SplatFade = { distance: number; clearAt: number; solidAt: number; movingBones?: readonly number[] };

export type SplatFaceRange = { first: number; count: number };

export type SplatGroup = {
  name: string;
  first: number;
  count: number;
  low: TrailVector;
  high: TrailVector;
  fade?: SplatFade;
  faces?: SplatFaceRange;
};

export type SplatCloud = {
  count: number;
  origin: TrailVector;
  step: number;
  palette: readonly number[];
  groups: readonly SplatGroup[];
  placements: readonly SplatPlacement[];
  motions: readonly SplatMotion[];
  fade?: SplatFade;
  place: Uint16Array;
  look: Uint8Array;
  light: Uint8Array;
  faces: Uint32Array;
};
