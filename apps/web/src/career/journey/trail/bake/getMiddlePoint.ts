import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

export function getMiddlePoint(vectors: readonly TrailVector[]): TrailVector {
  const total: [number, number, number] = [0, 0, 0];
  for (const vector of vectors) {
    total[0] += vector[0] / vectors.length;
    total[1] += vector[1] / vectors.length;
    total[2] += vector[2] / vectors.length;
  }
  return total;
}
