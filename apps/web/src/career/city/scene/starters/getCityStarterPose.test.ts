import { PerspectiveCamera, type Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { poseCityCamera } from "@/career/city/scene/poseCityCamera";
import { getCityStarterSpot } from "@/career/city/scene/starters/getCityStarterSpot";
import { getCityStarterCorners } from "@/career/city/scene/starters/getCityStarterCorners";
import { getCityStarterInset } from "@/career/city/scene/starters/getCityStarterInset";
import { getCityStarterPose } from "@/career/city/scene/starters/getCityStarterPose";
import { getCityStarterTurn } from "@/career/city/scene/starters/getCityStarterTurn";

const SCREENS = [
  { name: "a phone", width: 412, height: 915 },
  { name: "a small phone", width: 320, height: 568 },
  { name: "a phone on its side", width: 844, height: 390 },
  { name: "a desktop", width: 1280, height: 860 },
];

describe("getCityStarterPose", () => {
  it.each(SCREENS)("keeps all three starters between the panels on $name", ({ width, height }) => {
    const camera = new PerspectiveCamera(30, width / height, 1, 260);
    const inset = getCityStarterInset({ height });
    poseCityCamera({ camera, pose: getCityStarterPose({ width, height, inset }), width, height });
    camera.updateMatrixWorld();
    const boxes = [0, 1, 2].map((index) => {
      const spots = getCityStarterCorners(getCityStarterTurn({ index, focusedIndex: 0 })).map((corner: Vector3) => {
        const { x, y } = corner.project(camera);
        return { x: (x * 0.5 + 0.5) * width, y: (0.5 - y * 0.5) * height };
      });
      const across = spots.map(({ x }) => x);
      const down = spots.map(({ y }) => y);
      return { left: Math.min(...across), right: Math.max(...across), top: Math.min(...down), low: Math.max(...down) };
    });
    for (const { left, right, top, low } of boxes) {
      expect(left).toBeGreaterThanOrEqual(0);
      expect(right).toBeLessThanOrEqual(width);
      expect(top).toBeGreaterThanOrEqual(inset.top);
      expect(low).toBeLessThanOrEqual(height - inset.bottom);
    }
    expect(boxes[2]!.right).toBeLessThan(boxes[0]!.left);
    expect(boxes[0]!.right).toBeLessThan(boxes[1]!.left);
  });

  it("brings the focused starter to the front, larger", () => {
    const [front, right, left] = [0, 1, 2].map((index) =>
      getCityStarterSpot(getCityStarterTurn({ index: (index + 1) % 3, focusedIndex: 1 })),
    );
    expect(front!.x).toBeCloseTo(0);
    expect(right!.x).toBeCloseTo(-left!.x);
    expect(front!.scale / right!.scale).toBeGreaterThan(1.45);
  });
});
