import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

export const SplatMotionKind = {
  SPIN: { name: "SPIN", value: "spin" },
  SWING: { name: "SWING", value: "swing" },
  SLIDE: { name: "SLIDE", value: "slide" },
} as const;

export type SplatMotionKey = { at: number; value: number };

export type SplatMotion =
  | {
      kind: typeof SplatMotionKind.SPIN.value;
      bone: number;
      axis: TrailVector;
      pivot: TrailVector;
      speed: number;
    }
  | {
      kind: typeof SplatMotionKind.SWING.value;
      bone: number;
      axis: TrailVector;
      pivot: TrailVector;
      angle: number;
      speed: number;
    }
  | {
      kind: typeof SplatMotionKind.SLIDE.value;
      bone: number;
      along: TrailVector;
      keys: readonly SplatMotionKey[];
    };
