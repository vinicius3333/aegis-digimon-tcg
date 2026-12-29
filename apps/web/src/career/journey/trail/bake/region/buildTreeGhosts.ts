import { acaciaShapes } from "@/career/journey/trail/bake/scenery/acaciaShapes";
import { pineShapes } from "@/career/journey/trail/bake/scenery/pineShapes";
import { createSdfCylinder } from "@/career/journey/trail/bake/sdf/createSdfCylinder";
import { createSdfEllipsoid } from "@/career/journey/trail/bake/sdf/createSdfEllipsoid";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import type { SdfShape } from "@/career/journey/trail/bake/sdf/SdfShape";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import type { SplatPlacement } from "@/career/journey/trail/splat/SplatCloud";

function buildShape({ model, position: [x, y, z], scale }: SplatPlacement): SdfShape {
  const pine = pineShapes[model as keyof typeof pineShapes];
  if (!pine) {
    const { height, radius } = acaciaShapes[model as keyof typeof acaciaShapes];
    return createSdfEllipsoid({
      centre: [x, y + height * 0.92 * scale, z],
      radii: [radius * scale, height * 0.13 * scale, radius * scale],
    });
  }
  return joinSdfShapes(
    [0.2, 0.42, 0.66].map((level, tier) =>
      createSdfCylinder({
        base: [x, y + pine.height * level * scale, z],
        height: pine.height * 0.32 * scale,
        radius: pine.radius * (1 - tier * 0.3) * scale,
        topRadius: pine.radius * 0.2 * scale,
      }),
    ),
  );
}

export function buildTreeGhosts(placements: readonly SplatPlacement[]): SplatPart[] {
  return placements.map((placement) => ({ shape: buildShape(placement), paint: 0, isGhost: true }));
}
