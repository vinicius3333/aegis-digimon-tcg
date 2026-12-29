import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

export type SurfacePoint = { position: TrailVector; normal: TrailVector; isSharp?: boolean };

export type SplatPainter = (point: SurfacePoint) => number;

export type SplatPart = {
  shape: SdfShape;
  paint: number | SplatPainter;
  spacing?: number;
  kind?: SplatKind;
  bone?: number;
  sway?: (position: TrailVector) => number;
  phase?: number;
  isGhost?: boolean;
  isTurningThroughGround?: boolean;
};

type LampFence = { low: readonly [x: number, z: number]; high: readonly [x: number, z: number] };

export type SplatLamp = { position: TrailVector; reach: number; fence?: LampFence };

export type SplatMotes = {
  kind: SplatKind;
  count: number;
  low: TrailVector;
  high: TrailVector;
  color: number;
  size: number;
  amount: number;
  bone?: number;
};
