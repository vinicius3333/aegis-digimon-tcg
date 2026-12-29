import { cityTones } from "@/career/city/bake/cityTones";
import { cityStarterSpots } from "@/career/city/places/cityStarterSpots";
import { getSplatNoise } from "@/career/journey/trail/bake/getSplatNoise";
import { propPalette } from "@/career/journey/trail/bake/scenery/propPalette";
import { carveSdfShape } from "@/career/journey/trail/bake/sdf/carveSdfShape";
import { createSdfBox } from "@/career/journey/trail/bake/sdf/createSdfBox";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import type { SplatPainter, SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";

const PAVING = { z: 0.2, halfWidth: 5.4, halfDepth: 3.4, top: 0.07 } as const;
const ROAD = 1.06;
const EDGE = 0.04;
const RIM = 0.17;
const BLOCK = 0.62;
const JOINT = 0.05;
const RING = { from: 0.72, to: 0.83 } as const;
const GHOST = { width: 2, height: 2.8 } as const;
const { front, sides, height } = cityStarterSpots;

type Pedestal = { x: number; z: number; radius: number };

function getPavingReach(x: number, z: number): number {
  return Math.hypot(x / PAVING.halfWidth, (z - PAVING.z) / PAVING.halfDepth);
}

const paving: SdfShape = {
  measure: (x, y, z) => Math.max((getPavingReach(x, z) - 1) * PAVING.halfDepth, Math.abs(y) - PAVING.top),
  bounds: {
    low: [-PAVING.halfWidth, -PAVING.top, PAVING.z - PAVING.halfDepth],
    high: [PAVING.halfWidth, PAVING.top, PAVING.z + PAVING.halfDepth],
  },
};

const paintPaving: SplatPainter = ({ position: [x, , z] }) => {
  const patch = getSplatNoise({ x: x * 0.9, y: 6, z: z * 0.9 });
  if (Math.abs(x) > ROAD && getPavingReach(x, z) > 1 - EDGE + (patch - 0.5) * 0.03) {
    return cityTones.pavingEdge;
  }
  return patch > 0.6 ? cityTones.paving[1] : cityTones.paving[0];
};

function createStonePainter({ x, z, radius }: Pedestal): SplatPainter {
  const blocks = Math.round((Math.PI * 2 * radius) / BLOCK);
  return ({ position, normal }) => {
    const acrossX = position[0] - x;
    const acrossZ = position[2] - z;
    if (normal[1] > 0.5) {
      const grain = getSplatNoise({ x: position[0] * 3, y: 4, z: position[2] * 3 });
      return Math.hypot(acrossX, acrossZ) > radius - RIM
        ? cityTones.chalk
        : grain > 0.6
          ? cityTones.paving[1]
          : cityTones.paving[0];
    }
    const block = (Math.atan2(acrossZ, acrossX) / (Math.PI * 2)) * blocks;
    return Math.abs(block - Math.round(block)) < JOINT ? propPalette.iron[2] : propPalette.steel[0];
  };
}

function buildPedestal(pedestal: Pedestal): SplatPart[] {
  const { x, z, radius } = pedestal;
  return [
    {
      shape: createSdfCylinder({ base: [x, 0, z], height, radius, rounding: 0.05 }),
      paint: createStonePainter(pedestal),
      spacing: 0.05,
    },
    {
      shape: createSdfBox({
        centre: [x, height + 0.1 + (GHOST.height / 2) * radius, z - 0.3 * radius],
        half: [(GHOST.width / 2) * radius, (GHOST.height / 2) * radius, 0.05],
      }),
      paint: 0,
      isGhost: true,
    },
  ];
}

export function buildStarterStageParts(): SplatPart[] {
  return [
    { shape: paving, paint: paintPaving, spacing: 0.07 },
    ...[front, ...sides].flatMap(buildPedestal),
    {
      shape: carveSdfShape({
        body: createSdfCylinder({
          base: [front.x, height - 0.04, front.z],
          height: 0.08,
          radius: front.radius * RING.to,
        }),
        hole: createSdfCylinder({ base: [front.x, 0, front.z], height: 2, radius: front.radius * RING.from }),
      }),
      paint: 0xffffff,
      spacing: 0.045,
      kind: SplatKind.TINT.value,
    },
  ];
}
