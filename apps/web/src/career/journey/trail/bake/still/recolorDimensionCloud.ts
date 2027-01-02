import { Color } from "three";
import { mountInfinityBones } from "@/career/journey/trail/bake/scenery/mountInfinity/mountInfinityBones";
import type { SplatCloud } from "@/career/journey/trail/splat/SplatCloud";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import { splatPacking } from "@/career/journey/trail/splat/splatPacking";

const VIVID = 0.25;
const GREEN = { from: 85 / 360, to: 183 / 360 } as const;
const CYAN = { from: 183 / 360, to: 200 / 360 } as const;
const AMBER = { from: 30 / 360, to: 62 / 360 } as const;
const GROUND_WIRE = 0.3;
const MAGENTA_HUE = 316 / 360;
const ICE_HUE = 190 / 360;

type Tone = { h: number; s: number; l: number };
type Params = { tone: Tone; kind: number; bone: number };

function isWithin(hue: number, { from, to }: { from: number; to: number }): boolean {
  return hue >= from && hue < to;
}

function getGlow({ tone: { h, s, l }, kind, bone }: Params): Tone | undefined {
  if (s < VIVID) {
    return undefined;
  }
  if (isWithin(h, GREEN)) {
    const isPortal = bone === mountInfinityBones.portal && kind === SplatKind.GLOW.value;
    return isPortal ? { h: ICE_HUE, s: 1, l } : { h: MAGENTA_HUE, s: 1, l: l < GROUND_WIRE ? 0.3 : Math.max(0.5, l) };
  }
  if (isWithin(h, CYAN)) {
    return { h: ICE_HUE, s: 1, l: Math.max(0.6, l) };
  }
  return isWithin(h, AMBER) && kind === SplatKind.GLOW.value ? { h: ICE_HUE, s: 1, l: Math.max(0.78, l) } : undefined;
}

export function recolorDimensionCloud(cloud: SplatCloud): SplatCloud {
  const look = cloud.look.slice();
  const light = cloud.light.slice();
  const color = new Color();
  const tone: Tone = { h: 0, s: 0, l: 0 };
  for (let at = 0; at < look.length; at += 4) {
    const packed = look[at + 2]! * 256 + light[at + 3]!;
    const kind = Math.floor(look[at + 3]! / splatPacking.kindStride);
    const bone = look[at + 3]! % splatPacking.kindStride;
    color.setRGB((packed >> 11) / 31, ((packed >> 5) & 63) / 63, (packed & 31) / 31).getHSL(tone);
    const glow = getGlow({ tone, kind, bone });
    if (!glow) {
      continue;
    }
    const { r, g, b } = color.setHSL(glow.h, glow.s, glow.l);
    const changed = (Math.round(r * 31) << 11) | (Math.round(g * 63) << 5) | Math.round(b * 31);
    look[at + 2] = changed >> 8;
    light[at + 3] = changed & 255;
  }
  return { ...cloud, look, light };
}
