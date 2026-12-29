import { SplatBone } from "@/career/journey/trail/splat/SplatBone";
import type { SplatFade } from "@/career/journey/trail/splat/SplatCloud";

export function getFadingBones(fade: SplatFade | undefined): number {
  return [SplatBone.FADE.value, ...(fade?.movingBones ?? [])].reduce((mask, bone) => mask | (1 << bone), 0);
}
