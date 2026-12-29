import type { SplatPainter } from "@/career/journey/trail/bake/SplatPart";

const SHINE = [-0.12, 0.87, 0.48] as const;

type Params = { light: number; plain: number; deep: number };

export function createGlobePainter({ light, plain, deep }: Params): SplatPainter {
  return ({ normal: [x, y, z] }) => {
    const facing = x * SHINE[0] + y * SHINE[1] + z * SHINE[2];
    if (facing > 0.93) {
      return 0xffffff;
    }
    return facing > 0.45 ? light : facing > -0.25 ? plain : deep;
  };
}
