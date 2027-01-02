import { describe, expect, it } from "vitest";
import { getTrailPixelSize } from "@/career/journey/trail/getTrailPixelSize";

describe("getTrailPixelSize", () => {
  it("uses a finer grid on a narrow stage", () => {
    expect(getTrailPixelSize({ width: 390, devicePixelRatio: 2 })).toBe(1.5);
    expect(getTrailPixelSize({ width: 1280, devicePixelRatio: 1 })).toBe(2);
  });

  it("keeps every scene pixel a whole number of device pixels", () => {
    for (const devicePixelRatio of [1, 1.25, 1.5, 2, 2.625, 3]) {
      const size = getTrailPixelSize({ width: 1280, devicePixelRatio });
      expect(Number.isInteger(Math.round(size * devicePixelRatio * 1000) / 1000)).toBe(true);
    }
  });

  it("falls back to one device pixel per screen pixel for a broken ratio", () => {
    expect(getTrailPixelSize({ width: 1280, devicePixelRatio: 0 })).toBe(2);
  });
});
