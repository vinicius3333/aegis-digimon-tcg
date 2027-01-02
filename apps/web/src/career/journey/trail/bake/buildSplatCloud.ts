import type { BakedMote } from "@/career/journey/trail/bake/BakedMote";
import type { BakedSplat } from "@/career/journey/trail/bake/BakedSplat";
import { encodeSplatNormal } from "@/career/journey/trail/bake/encodeSplatNormal";
import { packMeshColor } from "@/career/journey/trail/bake/packMeshColor";
import { mergeSdfBounds } from "@/career/journey/trail/bake/sdf/mergeSdfBounds";
import type { SplatCloud, SplatFade, SplatGroup, SplatPlacement } from "@/career/journey/trail/splat/SplatCloud";
import type { SplatMotion } from "@/career/journey/trail/splat/SplatMotion";
import { splatPacking } from "@/career/journey/trail/splat/splatPacking";

const STEP = 0.008;
const LIGHT_LEVELS = 31;
const FULL_TURN = Math.PI * 2;
const MOTES = "motes";

type Batch = { name: string; splats: readonly BakedSplat[]; faces: readonly number[] };

type Params = {
  batches: readonly Batch[];
  motes?: readonly BakedMote[];
  placements?: readonly SplatPlacement[];
  motions?: readonly SplatMotion[];
  fade?: SplatFade;
};

function toByte(value: number): number {
  return Math.round(Math.min(1, Math.max(0, value)) * 255);
}

function toLevel(value: number): number {
  return Math.round((Math.round(Math.min(1, Math.max(0, value)) * LIGHT_LEVELS) / LIGHT_LEVELS) * 255);
}

function getBounds(splats: readonly BakedSplat[]) {
  return mergeSdfBounds(splats.map(({ position }) => ({ low: position, high: position })));
}

export function buildSplatCloud({ batches, motes = [], placements = [], motions = [], fade }: Params): SplatCloud {
  const filled = batches.filter(({ faces }) => faces.length > 0);
  const surface = filled.flatMap(({ splats }) => splats);
  const all = [...surface, ...motes];
  const { low: origin } = getBounds(all);
  const palette = [...new Set(motes.map(({ color }) => color))];
  const groups: SplatGroup[] = [];
  const place = new Uint16Array(all.length * 4);
  const look = new Uint8Array(all.length * 4);
  const light = new Uint8Array(all.length * 4);
  const faces = new Uint32Array(filled.reduce((total, batch) => total + batch.faces.length, 0));
  let faceEnd = 0;
  let first = 0;
  for (const batch of filled) {
    const count = batch.splats.length;
    const range = { first: faceEnd / 3, count: batch.faces.length / 3 };
    groups.push({ name: batch.name, first, count, ...getBounds(batch.splats), faces: range });
    for (const index of batch.faces) {
      faces[faceEnd] = first + index;
      faceEnd += 1;
    }
    first += count;
  }
  if (motes.length > 0) {
    groups.push({ name: MOTES, first, count: motes.length, ...getBounds(motes) });
  }

  all.forEach((splat, index) => {
    const at = index * 4;
    splat.position.forEach((value, axis) => {
      place[at + axis] = Math.round((value - origin[axis]!) / STEP);
    });
    place[at + 3] =
      toByte(Math.sqrt(splat.sway / splatPacking.swayReach)) * 256 + Math.floor(((splat.phase / FULL_TURN) % 1) * 255);
    const [colorHigh, colorLow] = packMeshColor(splat.color);
    const mote = motes[index - surface.length];
    look.set(
      [
        ...encodeSplatNormal(splat.normal),
        mote ? palette.indexOf(mote.color) : colorHigh,
        splat.kind * splatPacking.kindStride + splat.bone,
      ],
      at,
    );
    light.set(
      [
        toLevel(splat.openness),
        toLevel(splat.sun),
        toLevel(splat.lamp),
        mote ? Math.min(255, Math.max(1, Math.round(mote.size / splatPacking.sizeStep))) : colorLow,
      ],
      at,
    );
  });
  return {
    count: all.length,
    origin,
    step: STEP,
    palette,
    groups,
    placements,
    motions,
    ...(fade ? { fade } : {}),
    place,
    look,
    light,
    faces,
  };
}
