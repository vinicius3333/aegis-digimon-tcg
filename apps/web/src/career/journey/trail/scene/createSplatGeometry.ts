import { BufferAttribute, BufferGeometry } from "three";
import type { SplatCloud } from "@/career/journey/trail/splat/SplatCloud";

export function createSplatGeometry(cloud: SplatCloud): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(cloud.place, 4));
  geometry.setAttribute("look", new BufferAttribute(cloud.look, 4));
  geometry.setAttribute("light", new BufferAttribute(cloud.light, 4));
  return geometry;
}
