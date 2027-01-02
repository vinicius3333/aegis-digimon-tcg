import { PACK_SHAPE } from "@/packOpening/scene/packShape";

export function getPackTearEdge(x: number): number {
  return (
    PACK_SHAPE.tearHeight + Math.sin(x * 7 + 1.1) * 0.012 + Math.sin(x * 23 + 0.4) * 0.007 + Math.sin(x * 71) * 0.005
  );
}
