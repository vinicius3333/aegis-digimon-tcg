import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

export type SdfBounds = { low: TrailVector; high: TrailVector };

export type SdfMeasure = (x: number, y: number, z: number) => number;

export type SdfShape = { measure: SdfMeasure; bounds: SdfBounds };
