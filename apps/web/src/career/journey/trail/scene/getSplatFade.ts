import type { SplatFade } from "@/career/journey/trail/splat/SplatCloud";

type Params = { cameraZ: number; fade: SplatFade | undefined };

export function getSplatFade({ cameraZ, fade }: Params): number {
  if (!fade) {
    return 0;
  }
  const solid = (cameraZ + fade.distance - fade.clearAt) / (fade.solidAt - fade.clearAt);
  return 1 - Math.min(1, Math.max(0, solid));
}
