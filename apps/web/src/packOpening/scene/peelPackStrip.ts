import type { BufferGeometry } from "three";
import { PACK_SHAPE } from "@/packOpening/scene/packShape";

type Params = {
  geometry: BufferGeometry;
  rest: BufferGeometry;
  progress: number;
};

const CURL_RADIUS = 0.2;
const FULL_CURL = 2.5;
const LIFT = 0.24;

export function peelPackStrip({ geometry, rest, progress }: Params) {
  const source = rest.getAttribute("position");
  const target = geometry.getAttribute("position");
  const tearFront = (progress - 0.5) * PACK_SHAPE.width;
  for (let index = 0; index < source.count; index += 1) {
    const x = source.getX(index);
    const y = source.getY(index);
    const z = source.getZ(index);
    const torn = Math.max(0, tearFront - x);
    if (torn === 0) {
      target.setXYZ(index, x, y, z);
      continue;
    }
    const angle = Math.min(torn / CURL_RADIUS, FULL_CURL);
    const straight = torn - angle * CURL_RADIUS;
    target.setXYZ(
      index,
      tearFront - CURL_RADIUS * Math.sin(angle) - straight * Math.cos(angle) + z * Math.sin(angle),
      y + torn * LIFT,
      CURL_RADIUS * (1 - Math.cos(angle)) + straight * Math.sin(angle) + z * Math.cos(angle),
    );
  }
  target.needsUpdate = true;
  geometry.computeVertexNormals();
}
