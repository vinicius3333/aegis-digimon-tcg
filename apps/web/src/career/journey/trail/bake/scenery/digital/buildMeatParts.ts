import { digitalPalette } from "@/career/journey/trail/bake/scenery/digital/digitalPalette";
import { createSdfCapsule } from "@/career/journey/trail/bake/sdf/createSdfCapsule";
import { createSdfEllipsoid } from "@/career/journey/trail/bake/sdf/createSdfEllipsoid";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import { turnSdfShape } from "@/career/journey/trail/bake/sdf/turnSdfShape";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const LEAN = 0.3;

type Params = { at: TrailVector; size: number; turn: number };

export function buildMeatParts({ at: [x, y, z], size, turn }: Params): SplatPart[] {
  const centre: TrailVector = [x, y + size * 0.6, z];
  function pose(shape: SdfShape): SdfShape {
    return turnSdfShape({
      shape: turnSdfShape({ shape, axis: "z", angle: LEAN, pivot: centre }),
      axis: "y",
      angle: turn,
      pivot: centre,
    });
  }
  function knob(rise: number) {
    return [-1, 1].map((side) =>
      createSdfSphere({ centre: [x + side * size * 0.09, centre[1] + rise * size, z], radius: size * 0.15 }),
    );
  }
  return [
    {
      shape: pose(
        joinSdfShapes([
          createSdfCapsule({
            from: [x, centre[1] - size * 0.86, z],
            to: [x, centre[1] + size * 0.86, z],
            radius: size * 0.09,
          }),
          ...knob(0.88),
          ...knob(-0.88),
        ]),
      ),
      paint: digitalPalette.enamel[0],
      spacing: 0.036,
    },
    {
      shape: pose(createSdfEllipsoid({ centre, radii: [size * 0.42, size * 0.56, size * 0.42] })),
      paint: ({ position, normal }) => {
        const shine = Math.hypot(position[0] - x + size * 0.14, position[1] - centre[1] - size * 0.2);
        return shine < size * 0.14 && normal[2] > 0.3
          ? digitalPalette.meat[2]
          : normal[1] < -0.2
            ? digitalPalette.meat[1]
            : digitalPalette.meat[0];
      },
      spacing: 0.036,
    },
  ];
}
