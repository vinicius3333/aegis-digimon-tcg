import { describe, expect, it } from "vitest";
import { getSplatFade } from "@/career/journey/trail/scene/getSplatFade";

const fade = { distance: 33, clearAt: 21, solidAt: 26 };

describe("getSplatFade", () => {
  it("keeps the landmark solid from afar and clears it once it would cover the next stop", () => {
    expect(getSplatFade({ cameraZ: -3, fade })).toBe(0);
    expect(getSplatFade({ cameraZ: -16, fade })).toBe(1);
  });

  it("never hides a region without a landmark over the path", () => {
    expect(getSplatFade({ cameraZ: -16, fade: undefined })).toBe(0);
  });
});
