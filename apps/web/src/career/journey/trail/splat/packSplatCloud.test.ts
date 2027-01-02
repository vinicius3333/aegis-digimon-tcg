import { describe, expect, it } from "vitest";
import { packSplatCloud } from "@/career/journey/trail/splat/packSplatCloud";
import type { SplatCloud } from "@/career/journey/trail/splat/SplatCloud";
import { unpackSplatCloud } from "@/career/journey/trail/splat/unpackSplatCloud";

const cloud: SplatCloud = {
  count: 2,
  origin: [-3, 0.5, -20],
  step: 0.01,
  palette: [0xf3bb7b, 0x4c5284],
  groups: [{ name: "slab-0", first: 0, count: 2, low: [-3, 0.5, -20], high: [2, 1, -4] }],
  motions: [],
  placements: [{ model: "pine", position: [1, 0, -2], scale: 1.2 }],
  place: new Uint16Array([65535, 0, 300, 256, 0, 65535, 299, 511]),
  look: new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]),
  light: new Uint8Array([255, 254, 0, 9, 10, 11, 12, 13]),
  faces: new Uint32Array([2, 1, 0]),
};

describe("packSplatCloud", () => {
  it("gives back the same cloud after unpacking", () => {
    expect(unpackSplatCloud(packSplatCloud(cloud))).toEqual(cloud);
  });

  it("gives back every face, led by its last point and in the order of those points", () => {
    const faces = new Uint32Array([5, 4, 1, 1, 0, 5, 0, 9, 70000, 6, 3, 2, 70000, 12, 69999, 40000, 8, 7]);
    expect(Array.from(unpackSplatCloud(packSplatCloud({ ...cloud, faces })).faces)).toEqual([
      5, 4, 1, 5, 1, 0, 6, 3, 2, 40000, 8, 7, 70000, 0, 9, 70000, 12, 69999,
    ]);
  });

  it("refuses faces with a longer gap between leading points than the file can hold", () => {
    expect(() => packSplatCloud({ ...cloud, faces: new Uint32Array([5, 4, 1, 70000, 0, 9]) })).toThrow("lead no face");
  });

  it("rejects a foreign or cut-off file", () => {
    expect(() => unpackSplatCloud(new Uint8Array(40))).toThrow("not a trail splat cloud");
    expect(() => unpackSplatCloud(packSplatCloud(cloud).slice(0, -1))).toThrow("incomplete");
  });
});
