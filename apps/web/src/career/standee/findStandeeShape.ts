import type { StandeeShape } from "@/career/standee/StandeeShape";
import standeeShapes from "@/career/standee/standeeShapes.json";

const shapes: Readonly<Record<string, StandeeShape>> = standeeShapes;

export function findStandeeShape(name: string): StandeeShape | undefined {
  return shapes[name.toLowerCase()];
}
