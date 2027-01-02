import type { CityLayer, CityLayerBox } from "@/career/city/backdrop/CityLayers";

const STRIPS = 8;
const OVERLAP = 2;
const ROUND = Math.PI * 2;
const REACH = 0.05;
const TURNS = 0.85;
const SECONDS = 6;

export type CityWaveStrip = {
  box: CityLayerBox;
  lift: number;
  bend: number;
  liftDelay: number;
  bendDelay: number;
};

export function getCityWaveStrips(layer: CityLayer): CityWaveStrip[] {
  const { width, height } = layer;
  const step = width / STRIPS;
  const lift = REACH * height;
  return Array.from({ length: STRIPS }, (_, index) => {
    const along = (index + 0.5) / STRIPS;
    const growth = 1 / width;
    const wave = (ROUND * TURNS) / width;
    const late = TURNS * along;
    const lead = Math.atan2(-along * wave, growth) / ROUND;
    const box = {
      x: layer.x + index * step,
      y: layer.y,
      width: Math.min(step + OVERLAP, width - index * step),
      height,
      sheetX: layer.sheetX + index * step,
      sheetY: layer.sheetY,
    };
    return {
      box,
      lift: along * REACH * 100,
      bend: (Math.atan(lift * Math.hypot(growth, along * wave)) * 180) / Math.PI,
      liftDelay: (late - TURNS - 1) * SECONDS,
      bendDelay: (late - lead - TURNS - 1) * SECONDS,
    };
  });
}
