import { PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { cityPlaza } from "@/career/city/bake/cityPlaza";
import { getCityBackdropInset } from "@/career/city/scene/getCityBackdropInset";
import { getCityBackdropPose } from "@/career/city/scene/getCityBackdropPose";
import { poseCityCamera } from "@/career/city/scene/poseCityCamera";

const SCREENS = [
  { name: "a phone", width: 412, height: 915 },
  { name: "a small phone", width: 320, height: 568 },
  { name: "a phone on its side", width: 844, height: 390 },
  { name: "a desktop", width: 1280, height: 860 },
];
const DOME = [
  [0, 6.4, -18.6],
  [-3, 0, -17],
  [3, 0, -17],
] as const;
const { x, z, radius } = cityPlaza;
const PLAZA = [
  [x - radius, 0, z],
  [x + radius, 0, z],
  [x, 0, z + radius],
] as const;

describe("getCityBackdropPose", () => {
  it.each(SCREENS)("keeps the Shop and the egg plaza clear of the bar and the menu on $name", ({ width, height }) => {
    const inset = getCityBackdropInset({ width, height });
    const camera = new PerspectiveCamera(30, width / height, 1, 260);
    poseCityCamera({ camera, pose: getCityBackdropPose({ width, height, inset }), width, height });
    for (const point of [...DOME, ...PLAZA]) {
      const spot = new Vector3(...point).project(camera);
      const across = (spot.x * 0.5 + 0.5) * width;
      const down = (0.5 - spot.y * 0.5) * height;
      expect(across).toBeGreaterThan(inset.left);
      expect(across).toBeLessThan(width - inset.right);
      expect(down).toBeGreaterThan(inset.top);
      expect(down).toBeLessThan(height - inset.bottom);
    }
  });
});
