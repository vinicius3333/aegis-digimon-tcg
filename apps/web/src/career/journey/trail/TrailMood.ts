import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

export type TrailMood = {
  skyTop: string;
  skyHorizon: string;
  peak: string;
  peakSnow: string;
  cloud: string;
  cloudAmount: number;
  mist: string;
  mistStrength: number;
  isFoggy: boolean;
  aurora: number;
  data: string;
  dataAmount: number;
  gridAmount: number;
  storm: number;
  shade: TrailVector;
  night: TrailVector;
};
