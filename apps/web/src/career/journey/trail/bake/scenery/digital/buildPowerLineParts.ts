import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { createSdfPath } from "@/career/journey/trail/bake/sdf/createSdfPath";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const ARM = 0.95;
const SAG = 0.85;
const SEGMENTS = 5;

type Params = { feet: readonly TrailVector[]; height: number; isSnowy?: boolean };

type WireParams = { from: TrailVector; to: TrailVector };

function getWirePoints({ from, to }: WireParams): TrailVector[] {
  return Array.from({ length: SEGMENTS + 1 }, (_, index) => {
    const amount = index / SEGMENTS;
    const [x, y, z] = [0, 1, 2].map((axis) => from[axis]! + (to[axis]! - from[axis]!) * amount) as [
      number,
      number,
      number,
    ];
    return [x, y - SAG * 4 * amount * (1 - amount), z];
  });
}

export function buildPowerLineParts({ feet, height, isSnowy = false }: Params): SplatPart[] {
  const first = feet[0]!;
  const last = feet.at(-1)!;
  const heading = Math.atan2(last[0] - first[0], last[2] - first[2]);
  const across = [Math.cos(heading), -Math.sin(heading)] as const;
  function getArm([x, y, z]: TrailVector, reach: number, level: number): TrailVector {
    return [x + across[0] * reach, y + height + level, z + across[1] * reach];
  }
  return [
    {
      shape: joinSdfShapes(
        feet.map(([x, y, z]) =>
          createSdfCylinder({ base: [x, y - 0.5, z], height: height + 0.7, radius: 0.17, topRadius: 0.11 }),
        ),
      ),
      paint: ({ position: [, y], normal }) =>
        normal[1] > 0.6 && isSnowy
          ? digitalPalette.enamel[0]
          : Math.abs(y * 0.8 - Math.round(y * 0.8)) < 0.05
            ? digitalPalette.concrete[2]
            : digitalPalette.concrete[1],
      spacing: 0.052,
    },
    {
      shape: joinSdfShapes(
        feet.flatMap((foot) => [
          createSdfCapsule({ from: getArm(foot, -ARM, -0.25), to: getArm(foot, ARM, -0.25), radius: 0.08 }),
          createSdfCapsule({
            from: getArm(foot, -ARM * 0.7, -0.95),
            to: getArm(foot, ARM * 0.7, -0.95),
            radius: 0.07,
          }),
        ]),
      ),
      paint: ({ normal }) => (normal[1] > 0.5 && isSnowy ? digitalPalette.enamel[0] : digitalPalette.dark[2]),
      spacing: 0.048,
    },
    {
      shape: joinSdfShapes(
        feet.flatMap((foot) =>
          [-ARM, ARM].map((reach) => {
            const [x, y, z] = getArm(foot, reach, -0.18);
            return createSdfCylinder({ base: [x, y, z], height: 0.26, radius: 0.1 });
          }),
        ),
      ),
      paint: digitalPalette.enamel[0],
      spacing: 0.04,
    },
    {
      shape: joinSdfShapes(
        feet.slice(1).flatMap((foot, index) =>
          [-ARM, ARM].map((reach) =>
            createSdfPath({
              points: getWirePoints({ from: getArm(feet[index]!, reach, 0.08), to: getArm(foot, reach, 0.08) }),
              radius: 0.044,
            }),
          ),
        ),
      ),
      paint: digitalPalette.dark[1],
      spacing: 0.039,
    },
  ];
}
