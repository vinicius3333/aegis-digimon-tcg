import { Frustum, Matrix4, PerspectiveCamera } from "three";
import { describe, expect, it } from "vitest";
import { getVisibleSplatRanges } from "@/career/journey/trail/scene/getVisibleSplatRanges";
import type { SplatGroup } from "@/career/journey/trail/splat/SplatCloud";

function createGroup(index: number, x: number, z: number): SplatGroup {
  return { name: `tile-${index}`, first: index * 10, count: 10, low: [x - 1, 0, z - 1], high: [x + 1, 1, z + 1] };
}

function createFrustum(): Frustum {
  const camera = new PerspectiveCamera(40, 1, 1, 100);
  camera.updateMatrixWorld();
  return new Frustum().setFromProjectionMatrix(
    new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
  );
}

describe("getVisibleSplatRanges", () => {
  it("joins neighbouring tiles in view and skips the ones beside and behind the camera", () => {
    const groups = [
      createGroup(0, 0, 20),
      createGroup(1, 0, -20),
      createGroup(2, 2, -20),
      createGroup(3, 40, -20),
      createGroup(4, 0, -40),
    ];
    expect(getVisibleSplatRanges({ groups, frustum: createFrustum() })).toEqual([
      { first: 10, count: 20 },
      { first: 40, count: 10 },
    ]);
  });
});
