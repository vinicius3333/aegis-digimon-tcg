import { describe, expect, it } from "vitest";
import { cutStillLayer } from "@/career/city/bake/still/cutStillLayer";

const GREY = [100, 100, 100, 255];
const MAGENTA = [255, 0, 255, 255];

function createPixels(colors: readonly number[][]) {
  return { data: new Uint8ClampedArray(colors.flat()), width: 3, height: 2 };
}

describe("cutStillLayer", () => {
  const whole = createPixels([GREY, GREY, GREY, GREY, GREY, GREY]);

  it("keeps the colours of the painted object and crops to it", () => {
    const cut = cutStillLayer({ whole, painted: createPixels([GREY, GREY, GREY, GREY, MAGENTA, MAGENTA]) });
    expect(cut).toMatchObject({ x: 1, y: 1, width: 2, height: 1 });
    expect([...cut!.data]).toEqual([...GREY, ...GREY]);
  });

  it("returns nothing when the object is hidden", () => {
    expect(cutStillLayer({ whole, painted: whole })).toBeUndefined();
  });
});
