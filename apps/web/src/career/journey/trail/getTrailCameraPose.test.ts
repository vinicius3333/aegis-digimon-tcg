import { PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { careerTrailLayout } from "@/career/journey/trail/careerTrailLayout";
import { getTrailCameraPose } from "@/career/journey/trail/getTrailCameraPose";
import { trailStopShape } from "@/career/journey/trail/trailStopShape";

const desktop = { width: 1280, height: 860 };
const screens = [{ width: 320, height: 568 }, { width: 412, height: 915 }, { width: 844, height: 390 }, desktop];

describe("getTrailCameraPose", () => {
  const layout = careerTrailLayout;

  it("stands behind and above the focused stop and looks ahead", () => {
    const stop = layout.stops[5]!;
    const pose = getTrailCameraPose({ layout, progress: 5, ...desktop });
    expect(pose.position[2]).toBeGreaterThan(stop.z);
    expect(pose.position[1]).toBeGreaterThan(stop.y);
    expect(pose.target[2]).toBeLessThan(pose.position[2]);
    expect(pose.target[1]).toBeLessThan(pose.position[1]);
  });

  it("travels forward and upward as progress grows", () => {
    const early = getTrailCameraPose({ layout, progress: 2, ...desktop });
    const middle = getTrailCameraPose({ layout, progress: 2.5, ...desktop });
    const late = getTrailCameraPose({ layout, progress: 3, ...desktop });
    expect(middle.position[2]).toBeLessThan(early.position[2]);
    expect(late.position[2]).toBeLessThan(middle.position[2]);
    expect(late.position[1]).toBeGreaterThan(early.position[1]);
  });

  it("stays on the trail when progress leaves the range", () => {
    const last = layout.stops.length - 1;
    expect(getTrailCameraPose({ layout, progress: -4, ...desktop })).toEqual(
      getTrailCameraPose({ layout, progress: 0, ...desktop }),
    );
    expect(getTrailCameraPose({ layout, progress: last + 9, ...desktop })).toEqual(
      getTrailCameraPose({ layout, progress: last, ...desktop }),
    );
  });

  it.each(screens)("frames the focused card near the centre, at a readable size, at $width x $height", (screen) => {
    const { width, height } = screen;
    for (const stop of layout.stops) {
      const { position, target, fieldOfView } = getTrailCameraPose({ layout, progress: stop.index, ...screen });
      const camera = new PerspectiveCamera(fieldOfView, width / height);
      camera.position.set(...position);
      camera.lookAt(...target);
      camera.updateMatrixWorld();
      const base = stop.y + trailStopShape.pedestalHeight;
      const bottom = new Vector3(stop.x, base, stop.z).project(camera);
      const top = new Vector3(stop.x, base + trailStopShape.cardHeight, stop.z).project(camera);
      const cardWidth = ((top.y - bottom.y) / 2) * height * trailStopShape.cardRatio;
      expect(cardWidth).toBeGreaterThan(76);
      expect(cardWidth).toBeLessThan(96);
      expect(Math.abs(bottom.x)).toBeLessThan(0.36);
      expect(Math.abs(top.y + bottom.y) / 2).toBeLessThan(0.36);
    }
  });
});
