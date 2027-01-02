import { describe, expect, it } from "vitest";
import { getCityWaveStrips } from "@/career/city/backdrop/getCityWaveStrips";

const layer = { motion: "flag", x: 100, y: 40, width: 240, height: 216, sheetX: 10, sheetY: 20 } as const;
const SECONDS = 6;
const moments = [0, 0.8, 2.1, 3.6, 5.1];

function getHeights(time: number) {
  return getCityWaveStrips(layer).map(({ box, lift, bend, liftDelay, bendDelay }) => {
    const middle = (lift / 100) * layer.height * Math.sin(((time - liftDelay) / SECONDS) * Math.PI * 2);
    const slope = Math.tan((bend * Math.PI) / 180) * Math.sin(((time - bendDelay) / SECONDS) * Math.PI * 2);
    const half = layer.width / 16;
    return { start: middle - slope * half, end: middle + slope * half, x: box.x };
  });
}

describe("getCityWaveStrips", () => {
  it("keeps the strips of a flag joined while it waves", () => {
    for (const time of moments) {
      const strips = getHeights(time);
      for (let index = 1; index < strips.length; index += 1) {
        expect(Math.abs(strips[index]!.start - strips[index - 1]!.end)).toBeLessThan(3);
      }
    }
  });

  it("holds a flag at its pole and lets the far end move most", () => {
    const strips = getCityWaveStrips(layer);
    expect(strips[0]!.lift).toBeLessThan(1);
    expect(strips.at(-1)!.lift).toBeGreaterThan(strips[0]!.lift * 5);
  });

  it("starts every strip inside its loop, so nothing waits to move", () => {
    for (const { liftDelay, bendDelay } of getCityWaveStrips(layer)) {
      expect(Math.max(liftDelay, bendDelay)).toBeLessThanOrEqual(0);
    }
  });
});
