import type { BufferGeometry } from "three";
import { PACK_SHAPE } from "@/packOpening/scene/packShape";

type Params = {
  geometry: BufferGeometry;
  rest: BufferGeometry;
  facing: 1 | -1;
  progress: number;
};

const MOUTH_DEPTH = 0.7;
const MOUTH_GAP = 0.13;
const LIP_DROP = 0.07;
const FRONT_SOFTNESS = 0.4;

function clampUnit(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function openPackBody({ geometry, rest, facing, progress }: Params) {
  const source = rest.getAttribute("position");
  const target = geometry.getAttribute("position");
  const tearFront = progress * (PACK_SHAPE.width + FRONT_SOFTNESS) - PACK_SHAPE.width / 2;
  for (let index = 0; index < source.count; index += 1) {
    const x = source.getX(index);
    const y = source.getY(index);
    const across = 1 - ((x / PACK_SHAPE.width) * 2) ** 2;
    const reach = clampUnit((y - PACK_SHAPE.tearHeight + MOUTH_DEPTH) / MOUTH_DEPTH) ** 2;
    const mouth = clampUnit((tearFront - x) / FRONT_SOFTNESS) * reach * across;
    target.setXYZ(
      index,
      x,
      y - mouth * LIP_DROP * (facing === 1 ? 1 : 0.2),
      source.getZ(index) + facing * mouth * MOUTH_GAP,
    );
  }
  target.needsUpdate = true;
  geometry.computeVertexNormals();
}
