import { describe, expect, it } from "vitest";
import type { BakedSplat } from "@/career/journey/trail/bake/BakedSplat";
import { cutPaintBorders } from "@/career/journey/trail/bake/cutPaintBorders";
import type { SplatPainter } from "@/career/journey/trail/bake/SplatPart";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const RED = 0xd03030;
const BLUE = 0x3030d0;

function cut(paint: SplatPainter) {
  const corners: TrailVector[] = [
    [0, 0, 0],
    [0, 0, 1],
    [1, 0, 0],
    [1, 0, 1],
  ];
  const splats = corners.map((position): BakedSplat => ({
    position,
    normal: [0, 1, 0],
    color: paint({ position, normal: [0, 1, 0] }),
    openness: position[0],
    sun: 1,
    lamp: 0,
    kind: SplatKind.LIT.value,
    bone: 0,
    sway: 0,
    phase: 0,
  }));
  return cutPaintBorders({ splats, faces: [0, 1, 2, 2, 1, 3], paint });
}

function getArea({ splats, faces, tones }: ReturnType<typeof cut>, color: number): number {
  let total = 0;
  for (let first = 0; first < faces.length; first += 3) {
    const [a, b, c] = faces.slice(first, first + 3).map((index) => splats[index]!);
    const twice =
      (b!.position[2] - a!.position[2]) * (c!.position[0] - a!.position[0]) -
      (b!.position[0] - a!.position[0]) * (c!.position[2] - a!.position[2]);
    expect(twice).toBeGreaterThan(0);
    total += tones[first / 3] === color ? twice / 2 : 0;
  }
  return total;
}

describe("cutPaintBorders", () => {
  it("cuts faces along the line where the colour changes", () => {
    const mesh = cut(({ position: [x] }) => (x < 0.3 ? RED : BLUE));
    expect(getArea(mesh, RED)).toBeCloseTo(0.3, 1);
    expect(getArea(mesh, BLUE)).toBeCloseTo(0.7, 1);
    const border = mesh.splats.filter(({ isBorder }) => isBorder);
    border.forEach(({ openness }) => expect(openness).toBeCloseTo(0.3, 1));
  });

  it("keeps a stripe that runs between the corners", () => {
    const mesh = cut(({ position: [x] }) => (Math.abs(x - 0.5) < 0.1 ? RED : BLUE));
    expect(getArea(mesh, RED)).toBeCloseTo(0.2, 1);
  });

  it("keeps a plain face whole", () => {
    expect(cut(() => RED).faces).toEqual([0, 1, 2, 2, 1, 3]);
  });
});
