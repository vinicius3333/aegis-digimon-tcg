import type { BakedMote } from "@/career/journey/trail/bake/BakedMote";
import type { SplatMotes } from "@/career/journey/trail/bake/SplatPart";

type Params = { motes: readonly SplatMotes[]; random: () => number };

export function bakeMotes({ motes, random }: Params): BakedMote[] {
  const splats: BakedMote[] = [];
  for (const cloud of motes) {
    for (let index = 0; index < cloud.count; index += 1) {
      splats.push({
        position: [
          cloud.low[0] + (cloud.high[0] - cloud.low[0]) * random(),
          cloud.low[1] + (cloud.high[1] - cloud.low[1]) * random(),
          cloud.low[2] + (cloud.high[2] - cloud.low[2]) * random(),
        ],
        normal: [0, 1, 0],
        color: cloud.color,
        openness: 1,
        sun: 1,
        lamp: 1,
        size: cloud.size,
        kind: cloud.kind,
        bone: cloud.bone ?? 0,
        sway: cloud.amount * (0.6 + 0.4 * random()),
        phase: random() * Math.PI * 2,
      });
    }
  }
  return splats;
}
