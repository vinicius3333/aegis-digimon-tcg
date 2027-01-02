import { getSplatNoise } from "@/career/journey/trail/bake/getSplatNoise";
import { calmScenery } from "@/career/journey/trail/bake/region/calmScenery";
import { getRamp } from "@/career/journey/trail/bake/region/getRamp";
import type { RockLook } from "@/career/journey/trail/bake/region/RegionLook";
import type { SplatPainter } from "@/career/journey/trail/bake/SplatPart";
import { getTrailPoint } from "@/career/journey/trail/getTrailPoint";

const FACING = { side: 0.42, top: 0.86 } as const;

function mixTones(from: number, to: number, share: number): number {
  return [16, 8, 0].reduce((tone, shift) => {
    const start = (from >> shift) & 255;
    const end = (to >> shift) & 255;
    return tone | (Math.round(start + (end - start) * share) << shift);
  }, 0);
}

export function createRockPainter(look: RockLook): SplatPainter {
  return ({ position: [x, y, z], normal }) => {
    const patch = getSplatNoise({ x: x * calmScenery.rockPatch, y: y * 0.4, z: z * calmScenery.rockPatch });
    const top = patch > 0.55 ? look.top[1] : look.top[0];
    const facing = getRamp({ from: FACING.side, to: FACING.top, value: normal[1] });
    if (facing >= 1) {
      return top;
    }
    const wave = (getSplatNoise({ x: x * 0.3, y: 4, z: z * 0.3 }) - 0.5) * 1.5;
    const height = y - getTrailPoint({ distance: -z }).y - wave;
    const band = look.bands.find((entry) => Math.abs(height - entry.height) < entry.half);
    const layer = Math.floor((y - wave * 0.6) / calmScenery.rockLayer);
    const isPale = getSplatNoise({ x: x * 0.4, y: layer * 7.3, z: z * 0.4 }) > 0.58;
    const side = band ? band.tones[patch > 0.5 ? 1 : 0] : look.side[isPale ? 1 : 0];
    return mixTones(side, top, facing);
  };
}
