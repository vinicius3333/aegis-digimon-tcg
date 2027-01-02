import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { propPalette } from "@/career/journey/trail/bake/scenery/propPalette";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

type Params = { at: TrailVector; height: number; length: number; isTinted?: boolean };

export function buildFlagParts({ at, height, length, isTinted = false }: Params): SplatPart[] {
  const [x, y, z] = at;
  const drop = length * 0.6;
  const top = y + height - 0.12;
  return [
    {
      shape: createSdfCylinder({ base: [x, y - 0.3, z], height: height + 0.3, radius: 0.07 }),
      paint: digitalPalette.enamel[2],
      spacing: 0.04,
    },
    {
      shape: createSdfSphere({ centre: [x, y + height + 0.03, z], radius: 0.12 }),
      paint: digitalPalette.enamel[0],
      spacing: 0.04,
    },
    {
      shape: {
        measure: (atX, atY, atZ) => {
          const along = (atX - x) / length;
          const middle = top - drop / 2 - along * 0.12;
          const half = (drop / 2) * (1 - along * 0.35);
          const notch = Math.max(0, along - 0.68) * length * 1.5 - Math.abs(atY - middle);
          const ripple = Math.sin(along * 7) * 0.07;
          return (
            Math.max(
              x - atX,
              atX - x - length,
              Math.abs(atY - middle) - half,
              notch,
              Math.abs(atZ - z - ripple) - 0.03,
            ) * 0.8
          );
        },
        bounds: { low: [x, top - drop - 0.3, z - 0.15], high: [x + length, top + 0.1, z + 0.15] },
      },
      paint: isTinted
        ? 0xffffff
        : ({ position }) => {
            const along = (position[0] - x) / length;
            return along > 0.16 && along < 0.3 ? digitalPalette.enamel[0] : propPalette.redCloth[0];
          },
      spacing: 0.04,
      kind: isTinted ? SplatKind.TINT.value : SplatKind.LIT.value,
      sway: (position) => 0.16 * Math.max(0, (position[0] - x) / length),
      phase: (Math.abs(x) * 1.7) % 6,
    },
  ];
}
