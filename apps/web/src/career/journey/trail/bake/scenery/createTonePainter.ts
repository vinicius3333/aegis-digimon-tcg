import { pickTone } from "@/career/journey/trail/bake/scenery/pickTone";
import type { SplatPainter } from "@/career/journey/trail/bake/SplatPart";

type Params = { tones: readonly number[]; frequency: number };

export function createTonePainter({ tones, frequency }: Params): SplatPainter {
  return ({ position }) => pickTone({ tones, position, frequency });
}
