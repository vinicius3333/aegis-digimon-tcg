import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

export type StillBox = {
  origin: TrailVector;
  turn: number;
  low: TrailVector;
  high: TrailVector;
  isModel?: boolean;
  bone?: number;
};
