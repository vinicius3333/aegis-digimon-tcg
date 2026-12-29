import { describe, expect, it } from "vitest";
import { lightBackdropPixels } from "@/career/city/bake/still/lightBackdropPixels";

const grass = [90, 160, 64, 255];
const grade = { sun: [1.1, 1.05, 0.9], shade: [0.95, 1, 1.05], saturation: 1.1, contrast: 1.05 } as const;

function getLitGrass(): Uint8ClampedArray {
  const pixels = new Uint8ClampedArray(Array.from({ length: 16 }, () => grass).flat());
  lightBackdropPixels({ pixels, width: 4, grade });
  return pixels;
}

describe("lightBackdropPixels", () => {
  it("makes colours stronger, not paler", () => {
    const [red, green, blue] = getLitGrass();
    expect(green! - Math.min(red!, blue!)).toBeGreaterThan(160 - 64);
  });

  it("warms the side of the sun more than the far corner", () => {
    const pixels = getLitGrass();
    const [near, far] = [0, 60].map((index) => pixels[index]! - pixels[index + 2]!);
    expect(near).toBeGreaterThan(far!);
  });

  it("keeps the picture opaque", () => {
    expect(getLitGrass().filter((_, index) => index % 4 === 3)).toEqual(new Uint8ClampedArray(16).fill(255));
  });
});
