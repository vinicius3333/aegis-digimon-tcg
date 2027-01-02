import { describe, expect, it, vi } from "vitest";
import { placeSplatParts } from "@/career/journey/trail/bake/scenery/placeSplatParts";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";
import type { SplatPart, SurfacePoint } from "@/career/journey/trail/bake/SplatPart";

describe("placeSplatParts", () => {
  it("paints a placed part from its own space", () => {
    const paint = vi.fn<(point: SurfacePoint) => number>(() => 7);
    const part: SplatPart = { shape: createSdfSphere({ centre: [2, 0, 1], radius: 0.5 }), paint };
    const [placed] = placeSplatParts({ parts: [part], turn: 0.7, at: [10, 3, -4] });
    const { low, high } = placed!.shape.bounds;
    const middle = low.map((value, axis) => (value + high[axis]!) / 2) as [number, number, number];
    expect(placed!.shape.measure(...middle)).toBeCloseTo(-0.5);
    (placed!.paint as (point: SurfacePoint) => number)({ position: middle, normal: [0, 1, 0] });
    paint.mock.calls[0]![0].position.forEach((value, axis) => expect(value).toBeCloseTo([2, 0, 1][axis]!));
  });
});
