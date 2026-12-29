import type { SplatPainter } from "@/career/journey/trail/bake/SplatPart";

type Params = { tones: readonly [number, number]; width: number };

export function createStripePainter({ tones, width }: Params): SplatPainter {
  return ({ position: [x, y, z] }) => {
    const stripe = (x + y + z) / (width * 2);
    return stripe - Math.floor(stripe) < 0.5 ? tones[0] : tones[1];
  };
}
