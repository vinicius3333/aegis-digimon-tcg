import type { CareerFoe, CareerRegion } from "@aegis/shared/career/CareerRegion";

export type TrailPoint = { x: number; y: number; z: number };

export type TrailStop = TrailPoint & {
  index: number;
  distance: number;
  foe: CareerFoe;
  region: CareerRegion;
  regionIndex: number;
  number: number;
};

export type TrailRegionSpan = {
  region: CareerRegion;
  index: number;
  start: number;
  end: number;
  firstStop: number;
  lastStop: number;
};

export type TrailLayout = {
  stops: readonly TrailStop[];
  regions: readonly TrailRegionSpan[];
  start: number;
  end: number;
};
