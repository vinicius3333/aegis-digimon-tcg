import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatBone } from "@/career/journey/trail/splat/SplatBone";

export function fadeSplatParts(parts: readonly SplatPart[]): SplatPart[] {
  return parts.map((part) => ({ ...part, bone: part.bone ?? SplatBone.FADE.value }));
}
