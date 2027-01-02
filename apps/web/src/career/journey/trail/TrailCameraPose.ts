export type TrailVector = readonly [number, number, number];

export type TrailCameraPose = { position: TrailVector; target: TrailVector; fieldOfView: number; depth: number };
