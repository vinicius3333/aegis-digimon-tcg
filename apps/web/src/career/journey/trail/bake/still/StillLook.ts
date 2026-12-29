import type { CityGlow } from "@/career/city/backdrop/CityGlow";
import type { SplatLampLook } from "@/career/journey/trail/scene/SplatLampLook";
import type { SplatCloud } from "@/career/journey/trail/splat/SplatCloud";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";
import type { TrailMood } from "@/career/journey/trail/TrailMood";

export type StillLook = {
  regionId: string;
  mood: TrailMood;
  lamp: SplatLampLook;
  lampGlow: CityGlow;
  stopRim: string;
  rim: { from: TrailVector; color: TrailVector };
  recolor: (cloud: SplatCloud) => SplatCloud;
};
