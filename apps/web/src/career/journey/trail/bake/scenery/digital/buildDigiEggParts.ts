import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { EggPattern } from "@/career/journey/trail/bake/scenery/digital/EggPattern";
import { isOnEggPattern } from "@/career/journey/trail/bake/scenery/digital/isOnEggPattern";
import { carveSdfShape } from "@/career/journey/trail/bake/sdf/carveSdfShape";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { createSdfEgg } from "@/career/journey/trail/bake/sdf/createSdfEgg";
import { createSdfEllipsoid } from "@/career/journey/trail/bake/sdf/createSdfEllipsoid";
import type { SplatPart, SurfacePoint } from "@/career/journey/trail/bake/SplatPart";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

type Params = {
  at: TrailVector;
  height: number;
  pattern: EggPattern;
  mark: number;
  isCradled?: boolean;
};

export function buildDigiEggParts({ at, height, pattern, mark, isCradled = false }: Params): SplatPart[] {
  const base: TrailVector = [at[0], at[1] + (isCradled ? height * 0.24 : -height * 0.08), at[2]];
  const cradle = height * 0.42;
  return [
    {
      shape: createSdfEgg({ base, height }),
      paint: ({ position, normal }) =>
        isOnEggPattern({ position, base, height, pattern })
          ? mark
          : normal[1] < -0.2
            ? digitalPalette.shell[1]
            : digitalPalette.shell[0],
      spacing: height > 1.4 ? 0.046 : 0.038,
    },
    ...(isCradled
      ? [
          {
            shape: carveSdfShape({
              body: createSdfCylinder({
                base: [at[0], at[1] - 0.05, at[2]],
                height: height * 0.42,
                radius: cradle * 0.8,
                topRadius: cradle * 1.12,
                rounding: 0.04,
              }),
              hole: createSdfEllipsoid({
                centre: [at[0], at[1] + height * 0.52, at[2]],
                radii: [cradle * 1.02, height * 0.36, cradle * 1.02],
              }),
            }),
            paint: ({ position: [x, y, z] }: SurfacePoint) => {
              const turn = Math.atan2(z - at[2], x - at[0]) * 2.2;
              return Math.abs(turn - Math.round(turn)) < 0.14 && y > at[1] + 0.05
                ? digitalPalette.data[0]
                : y > at[1] + height * 0.32
                  ? digitalPalette.enamel[0]
                  : digitalPalette.enamel[2];
            },
            spacing: 0.04,
          },
        ]
      : []),
  ];
}
