import type { CityGlow } from "@/career/city/backdrop/CityGlow";
import type { CityMotion } from "@/career/city/backdrop/CityMotion";

export type CityLayerBox = {
  x: number;
  y: number;
  width: number;
  height: number;
  sheetX: number;
  sheetY: number;
};

export type CityLayer = CityLayerBox & { motion: CityMotion };

export type CityLight = { glow: CityGlow; x: number; y: number; size: number };

export type CityLayers = {
  picture: readonly [width: number, height: number];
  sheet: readonly [width: number, height: number];
  skyHeight: number;
  layers: readonly CityLayer[];
  lights: readonly CityLight[];
};
