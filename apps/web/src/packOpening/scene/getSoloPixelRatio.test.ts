import { describe, expect, it } from "vitest";
import { getSoloPixelRatio } from "@/packOpening/scene/getSoloPixelRatio";

const phone = { width: 412, height: 915, deviceRatio: 2.6, isTouch: true, isSlow: false };
const desktop = { width: 1728, height: 1000, deviceRatio: 2, isTouch: false, isSlow: false };

describe("getSoloPixelRatio", () => {
  it("never draws more than the pixel budget", () => {
    expect(desktop.width * desktop.height * getSoloPixelRatio(desktop) ** 2).toBeCloseTo(2_500_000);
  });

  it("keeps a small window as sharp as its screen, up to twice", () => {
    expect(getSoloPixelRatio({ ...desktop, width: 640, height: 480 })).toBe(2);
    expect(getSoloPixelRatio({ ...desktop, width: 640, height: 480, deviceRatio: 1 })).toBe(1);
  });

  it("draws less on a phone, and least after slow frames", () => {
    expect(getSoloPixelRatio(phone)).toBe(1.5);
    expect(getSoloPixelRatio({ ...phone, isSlow: true })).toBe(1);
  });
});
