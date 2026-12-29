import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

export type StillView = {
  eye: TrailVector;
  aim: TrailVector;
  fieldOfView: number;
  at?: readonly [x: number, y: number];
  far?: number;
};
