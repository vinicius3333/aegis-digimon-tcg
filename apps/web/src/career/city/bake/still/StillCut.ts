import type { CityGlow } from "@/career/city/backdrop/CityGlow";
import type { CityMotion } from "@/career/city/backdrop/CityMotion";
import type { StillPlace } from "@/career/city/bake/still/stillPlaces";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

export type StillCut = {
  motion: CityMotion;
  place: StillPlace;
  low: TrailVector;
  high: TrailVector;
  leftOutOf?: readonly string[];
};

export type StillLight = { glow: CityGlow; place: StillPlace; at: TrailVector; radius: number };
