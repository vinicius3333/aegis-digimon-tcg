import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const LEVELS = 63;

function toByte(value: number): number {
  return Math.round((Math.round((value * 0.5 + 0.5) * LEVELS) / LEVELS) * 255);
}

export function encodeSplatNormal([x, y, z]: TrailVector): [number, number] {
  const sum = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1;
  let across = x / sum;
  let along = z / sum;
  if (y < 0) {
    const folded = (1 - Math.abs(along)) * (across >= 0 ? 1 : -1);
    along = (1 - Math.abs(across)) * (along >= 0 ? 1 : -1);
    across = folded;
  }
  return [toByte(across), toByte(along)];
}
