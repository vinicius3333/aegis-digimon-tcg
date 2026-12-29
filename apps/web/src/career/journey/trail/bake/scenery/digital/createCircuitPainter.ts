import { isOnCircuit } from "@/career/journey/trail/bake/scenery/digital/isOnCircuit";
import type { SplatPainter } from "@/career/journey/trail/bake/SplatPart";

type Params = { board: SplatPainter | number; trace: number; pitch: number };

export function createCircuitPainter({ board, trace, pitch }: Params): SplatPainter {
  return (point) => {
    const [x, y, z] = point.position;
    const [normalX, normalY] = point.normal;
    const isOnTrace =
      Math.abs(normalY) > 0.7
        ? isOnCircuit({ across: x, up: z, pitch })
        : isOnCircuit({ across: Math.abs(normalX) > 0.7 ? z : x, up: y, pitch });
    if (isOnTrace) {
      return trace;
    }
    return typeof board === "number" ? board : board(point);
  };
}
