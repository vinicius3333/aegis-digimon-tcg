import { carveSdfShape } from "@/career/journey/trail/bake/sdf/carveSdfShape";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SplatPart, SurfacePoint } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";

const STONE = {
  top: 0x9aa1bd,
  topDark: 0x858cab,
  side: 0x646b8c,
  joint: 0x343955,
  trace: 0x4fb7cf,
};

const LIGHTS = 12;
const JOINT = 0.028;
const TRACE = { arms: 16, inner: 0.3, middle: 0.56, outer: 0.84, half: 0.024, pad: 0.06 } as const;

function isOnRing(reach: number, radius: number): boolean {
  return Math.abs(reach - radius) < TRACE.half;
}

function isOnTrace(x: number, z: number): boolean {
  const reach = Math.hypot(x, z);
  const slice = (Math.PI * 2) / TRACE.arms;
  const arm = Math.round(Math.atan2(z, x) / slice);
  const angle = arm * slice;
  const along = x * Math.cos(angle) + z * Math.sin(angle);
  const aside = Math.abs(z * Math.cos(angle) - x * Math.sin(angle));
  const isLong = arm % 2 === 0;
  const start = isLong ? TRACE.inner : TRACE.middle;
  const isOnArm = aside < TRACE.half && along > start && along < TRACE.outer;
  const isOnPad = !isLong && Math.hypot(along - start, aside) < TRACE.pad;
  return isOnArm || isOnPad || isOnRing(reach, TRACE.inner) || isOnRing(reach, TRACE.outer);
}

function createStonePainter(blocks: number, top: number) {
  return ({ position: [x, y, z] }: SurfacePoint): number => {
    const reach = Math.hypot(x, z);
    const slice = (Math.PI * 2) / blocks;
    const turn = Math.atan2(z, x);
    const isJoint = Math.abs(reach * Math.sin(turn - Math.round(turn / slice) * slice)) < JOINT;
    if (y > top) {
      if (reach < TRACE.outer + TRACE.pad && isOnTrace(x, z)) {
        return STONE.trace;
      }
      return isJoint && reach > 1.3 ? STONE.topDark : STONE.top;
    }
    return isJoint ? STONE.joint : STONE.side;
  };
}

export function buildPedestalParts(): SplatPart[] {
  return [
    {
      shape: joinSdfShapes([
        createSdfCylinder({ base: [0, -0.25, 0], height: 0.36, radius: 1.68 }),
        createSdfCylinder({ base: [0, 0.1, 0], height: 0.1, radius: 1.68, topRadius: 1.58 }),
      ]),
      paint: createStonePainter(12, 0.115),
      spacing: 0.045,
    },
    {
      shape: createSdfCylinder({ base: [0, 0.1, 0], height: 0.28, radius: 1.3 }),
      paint: createStonePainter(9, 0.36),
      spacing: 0.045,
    },
    {
      shape: carveSdfShape({
        body: createSdfCylinder({ base: [0, 0.18, 0], height: 0.23, radius: 1.33 }),
        hole: createSdfCylinder({ base: [0, 0, 0], height: 1, radius: 1.04 }),
      }),
      paint: 0xffffff,
      spacing: 0.042,
      kind: SplatKind.TINT.value,
    },
    {
      shape: joinSdfShapes(
        Array.from({ length: LIGHTS }, (_, index) => {
          const turn = ((index + 0.5) / LIGHTS) * Math.PI * 2;
          return createSdfSphere({ centre: [Math.cos(turn) * 1.63, 0.04, Math.sin(turn) * 1.63], radius: 0.085 });
        }),
      ),
      paint: 0xffffff,
      spacing: 0.04,
      kind: SplatKind.TINT.value,
    },
  ];
}
