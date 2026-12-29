import { Matrix4, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { poseSplatBones } from "@/career/journey/trail/scene/poseSplatBones";
import { SplatMotionKind, type SplatMotion } from "@/career/journey/trail/splat/SplatMotion";

function createBones(): Matrix4[] {
  return [new Matrix4(), new Matrix4(), new Matrix4()];
}

describe("poseSplatBones", () => {
  it("spins a part around its own pivot and leaves the others still", () => {
    const bones = createBones();
    const spin: SplatMotion = {
      kind: SplatMotionKind.SPIN.value,
      bone: 2,
      axis: [0, 0, 1],
      pivot: [5, 1, 0],
      speed: Math.PI,
    };
    poseSplatBones({ motions: [spin], time: 1, bones });
    const tip = new Vector3(6, 1, 0).applyMatrix4(bones[2]!);
    expect(tip.x).toBeCloseTo(4);
    expect(tip.y).toBeCloseTo(1);
    expect(bones[1]!.equals(new Matrix4())).toBe(true);
  });

  it("slides between keys, repeats, and starts afresh on every call", () => {
    const bones = createBones();
    const keys = [
      { at: 0, value: 0 },
      { at: 2, value: 4 },
      { at: 4, value: 0 },
    ];
    const slide: SplatMotion = { kind: SplatMotionKind.SLIDE.value, bone: 1, along: [0, 1, 0], keys };
    poseSplatBones({ motions: [slide], time: 1, bones });
    poseSplatBones({ motions: [slide], time: 6, bones });
    expect(new Vector3().applyMatrix4(bones[1]!).y).toBeCloseTo(4);
  });
});
