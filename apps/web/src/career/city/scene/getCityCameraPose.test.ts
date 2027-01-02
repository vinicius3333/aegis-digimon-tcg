import { PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { CityLotId } from "@/career/city/places/CityLotId";
import { cityLots } from "@/career/city/places/cityLots";
import { getCityCameraPose } from "@/career/city/scene/getCityCameraPose";

const NARROW_INSET = { top: 12, right: 12, bottom: 12, left: 12 };
const STAGES = [
  { name: "a desktop", width: 1280, height: 804, inset: { top: 70, right: 388, bottom: 20, left: 20 } },
  { name: "a wide desktop", width: 1920, height: 1024, inset: { top: 70, right: 388, bottom: 20, left: 20 } },
  { name: "a phone", width: 390, height: 724, inset: { top: 64, right: 8, bottom: 200, left: 8 } },
  { name: "a small phone", width: 320, height: 460, inset: { top: 60, right: 8, bottom: 210, left: 8 } },
  { name: "a phone on its side", width: 844, height: 270, inset: { top: 44, right: 292, bottom: 8, left: 8 } },
  { name: "a full screen", width: 1920, height: 1080, inset: NARROW_INSET },
  { name: "a full phone on its side", width: 844, height: 390, inset: NARROW_INSET },
  { name: "a full small phone", width: 320, height: 640, inset: NARROW_INSET },
];
const newCity = cityLots.filter(({ id }) => id === CityLotId.SHOP.value || id === CityLotId.NATIVE_FOREST.value);

describe("getCityCameraPose", () => {
  it.each(STAGES.flatMap((stage) => [cityLots, newCity].map((lots) => ({ ...stage, lots, count: lots.length }))))(
    "keeps $count open places clear of the panels on $name",
    ({ width, height, inset, lots }) => {
      const pose = getCityCameraPose({ width, height, inset, lots });
      const camera = new PerspectiveCamera(pose.fieldOfView, width / height, 1, 400);
      camera.position.set(...pose.position);
      camera.rotation.set(-pose.pitch, 0, 0);
      camera.setViewOffset(width, height, pose.offset[0], pose.offset[1], width, height);
      camera.updateMatrixWorld();
      for (const { building, height: top, pedestal } of lots) {
        const points = [
          [building[0], 0, building[1]],
          [building[0], top, building[1]],
          [pedestal[0], 0, pedestal[1]],
        ] as const;
        for (const point of points) {
          const { x, y } = new Vector3(...point).project(camera);
          const across = (x * 0.5 + 0.5) * width;
          const down = (0.5 - y * 0.5) * height;
          expect(across).toBeGreaterThan(inset.left);
          expect(across).toBeLessThan(width - inset.right);
          expect(down).toBeGreaterThan(inset.top);
          expect(down).toBeLessThan(height - inset.bottom);
        }
      }
    },
  );
});
