import { buildDataCubeParts } from "@/career/journey/trail/bake/scenery/digital/buildDataCubeParts";
import { createCircuitPainter } from "@/career/journey/trail/bake/scenery/digital/createCircuitPainter";
import { isOnCircuit } from "@/career/journey/trail/bake/scenery/digital/isOnCircuit";
import { freezelandBones } from "@/career/journey/trail/bake/scenery/freezeland/freezelandBones";
import { icePalette } from "@/career/journey/trail/bake/scenery/freezeland/icePalette";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SplatPainter, SplatPart, SurfacePoint } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const FLOOR = 0.9;
const PILLAR = 4.2;
const PILLARS = [-3.3, -1.65, 1.65, 3.3] as const;
const ROOF = FLOOR + PILLAR;
const LIP = 0.05;
const STEPS = [0, 1, 2] as const;

export const iceSanctuaryShape = { crest: [0, ROOF + 3.1, 0.4] as TrailVector } as const;

function measureGable(x: number, y: number): number {
  return ((y - ROOF - 0.35) * 2.2 + Math.abs(x) - 4.2) * 0.4;
}

function createIcePainter(isSnowy: (position: TrailVector) => boolean): SplatPainter {
  return ({ position, normal }) => (isSnowy(position) ? icePalette.snow[0] : paintIce({ position, normal }));
}

function createLedgePainter(ledges: readonly number[]): SplatPainter {
  return createIcePainter(([, y]) => ledges.some((ledge) => y > ledge - LIP && y < ledge + LIP));
}

function paintIce({ position: [x, y, z], normal }: SurfacePoint): number {
  const shine = (x + y * 0.7 + z * 0.4) * 0.55;
  if (y > FLOOR + 0.4 && shine - Math.floor(shine) < 0.13) {
    return icePalette.ice[3];
  }
  return normal[0] > 0.6 ? icePalette.ice[1] : normal[0] < -0.6 ? icePalette.ice[2] : icePalette.ice[0];
}

export function buildIceSanctuaryParts(): SplatPart[] {
  const { crest } = iceSanctuaryShape;
  const slab = createSdfBox({ centre: [0, ROOF + 1.05, 0.2], half: [4.4, 1.05, 1.35] });
  return [
    {
      shape: joinSdfShapes(
        STEPS.map((step) =>
          createSdfBox({
            centre: [0, FLOOR - 0.3 * step - 0.35, 0.3 + step * 0.22],
            half: [4.1 + step * 0.32, 0.35, 2 + step * 0.45],
          }),
        ),
      ),
      paint: createLedgePainter(STEPS.map((step) => FLOOR - 0.3 * step)),
      spacing: 0.08,
    },
    {
      shape: joinSdfShapes([
        ...PILLARS.flatMap((x) => [
          createSdfBox({ centre: [x, FLOOR + PILLAR / 2, 1.5], half: [0.4, PILLAR / 2, 0.4] }),
          createSdfBox({ centre: [x, FLOOR + 0.14, 1.5], half: [0.56, 0.2, 0.56] }),
          createSdfBox({ centre: [x, ROOF - 0.12, 1.5], half: [0.56, 0.2, 0.56] }),
        ]),
        createSdfBox({ centre: [0, FLOOR + PILLAR / 2, -0.7], half: [3.7, PILLAR / 2, 0.5] }),
        createSdfBox({ centre: [0, ROOF + 0.18, 0.2], half: [4.3, 0.28, 1.75] }),
      ]),
      paint: createLedgePainter([FLOOR + 0.34, ROOF + 0.08, ROOF + 0.46]),
      spacing: 0.068,
    },
    {
      shape: {
        measure: (x, y, z) => Math.max(slab.measure(x, y, z), measureGable(x, y)),
        bounds: slab.bounds,
      },
      paint: createIcePainter(([x, y]) => measureGable(x, y) > -LIP),
      spacing: 0.068,
    },
    {
      shape: joinSdfShapes(
        PILLARS.map((x) =>
          createSdfBox({ centre: [x, FLOOR + PILLAR / 2, 1.9], half: [0.24, PILLAR / 2 - 0.45, 0.035] }),
        ),
      ),
      paint: createCircuitPainter({ board: icePalette.ice[2], trace: icePalette.core[1], pitch: 0.3 }),
      spacing: 0.044,
      kind: SplatKind.GLOW.value,
    },
    {
      shape: createSdfBox({ centre: [0, FLOOR + 1.5, -0.2], half: [1.05, 1.5, 0.08] }),
      paint: ({ position: [x, y] }) => {
        if (Math.abs(x) > 0.9 || y > FLOOR + 2.85) {
          return icePalette.core[1];
        }
        return isOnCircuit({ across: Math.abs(x), up: y, pitch: 0.36 }) ? icePalette.core[1] : icePalette.core[2];
      },
      spacing: 0.05,
      kind: SplatKind.GLOW.value,
    },
    ...buildDataCubeParts({ at: crest, size: 1.25, turn: 0.6, tones: icePalette.core, bone: freezelandBones.crest }),
    {
      shape: joinSdfShapes(
        Array.from({ length: 12 }, (_, index) => {
          const x = -4 + index * 0.73;
          return createSdfCapsule({
            from: [x, ROOF + 0.02, 1.9],
            to: [x, ROOF - 0.35 - (index % 3) * 0.2, 1.9],
            radius: 0.1,
            endRadius: 0.02,
          });
        }),
      ),
      paint: icePalette.ice[3],
      spacing: 0.046,
    },
  ];
}
