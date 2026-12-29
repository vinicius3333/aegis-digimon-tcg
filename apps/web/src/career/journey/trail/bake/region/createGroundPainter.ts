import { getSplatNoise } from "@/career/journey/trail/bake/getSplatNoise";
import { calmScenery } from "@/career/journey/trail/bake/region/calmScenery";
import type { RegionGround } from "@/career/journey/trail/bake/region/RegionGround";
import type { GroundLook } from "@/career/journey/trail/bake/region/RegionLook";
import type { GroundPainter } from "@/career/journey/trail/bake/region/RegionPlan";
import type { SplatPainter } from "@/career/journey/trail/bake/SplatPart";

const TRAIL_EDGE = 1.15;
const TRAIL_RIM = 0.13;
const BORDER = 0.3;

type Params = {
  ground: RegionGround;
  look: GroundLook;
  before: GroundLook;
  origin: number;
  paintGround?: GroundPainter;
};

export function createGroundPainter({ ground, look, before, origin, paintGround }: Params): SplatPainter {
  return ({ position: [x, , z] }) => {
    const distance = -z;
    const isBefore = ground.isBefore(x, distance);
    const own = isBefore ? before : look;
    const patch = getSplatNoise({ x: x * calmScenery.groundPatch, y: 6, z: z * calmScenery.groundPatch });
    const ragged = (getSplatNoise({ x: x * 1.6, y: 8, z: z * 1.6 }) - 0.5) * 0.16;
    const gap = ground.getTrailGap(x, distance) + ragged;
    if (gap < TRAIL_EDGE) {
      if (gap > TRAIL_EDGE - TRAIL_RIM) {
        return own.pathEdge;
      }
      return patch > 0.6 ? own.path[1] : own.path[0];
    }
    if (isBefore !== ground.isBefore(x, distance + BORDER)) {
      return own.edge;
    }
    const special = isBefore ? undefined : paintGround?.({ x, along: distance - origin });
    if (special !== undefined) {
      return special;
    }
    if (getSplatNoise({ x: x * 6, y: 3, z: z * 6 }) > calmScenery.speckAbove) {
      return own.speck;
    }
    return patch > 0.55 ? own.base[1] : own.base[0];
  };
}
