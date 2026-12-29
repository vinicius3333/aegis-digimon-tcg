import type { SdfMeasure } from "@/career/journey/trail/bake/sdf/SdfShape";
import type { SurfacePoint } from "@/career/journey/trail/bake/SplatPart";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const STEPS = 8;
const PROBE = 0.004;
const CLOSE_ENOUGH = 0.0008;
const TOO_FAR = 0.012;

type Params = { measure: SdfMeasure; start: TrailVector };

export function projectOntoSurface({ measure, start }: Params): SurfacePoint | undefined {
  let [x, y, z] = start;
  let normalX = 0;
  let normalY = 1;
  let normalZ = 0;
  let distance = 0;
  for (let step = 0; step < STEPS; step += 1) {
    distance = measure(x, y, z);
    normalX = measure(x + PROBE, y, z) - measure(x - PROBE, y, z);
    normalY = measure(x, y + PROBE, z) - measure(x, y - PROBE, z);
    normalZ = measure(x, y, z + PROBE) - measure(x, y, z - PROBE);
    const length = Math.hypot(normalX, normalY, normalZ) || 1;
    normalX /= length;
    normalY /= length;
    normalZ /= length;
    if (Math.abs(distance) < CLOSE_ENOUGH) {
      break;
    }
    x -= distance * normalX;
    y -= distance * normalY;
    z -= distance * normalZ;
  }
  if (Math.abs(distance) > TOO_FAR) {
    return undefined;
  }
  return { position: [x, y, z], normal: [normalX, normalY, normalZ] };
}
