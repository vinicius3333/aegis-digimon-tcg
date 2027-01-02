import { describe, expect, it } from "vitest";
import { mountInfinityBones } from "@/career/journey/trail/bake/scenery/mountInfinity/mountInfinityBones";
import { recolorDimensionCloud } from "@/career/journey/trail/bake/still/recolorDimensionCloud";
import type { SplatCloud } from "@/career/journey/trail/splat/SplatCloud";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import { splatPacking } from "@/career/journey/trail/splat/splatPacking";

const GREEN = 0b01101_111111_10100;
const GROUND_WIRE = 0b00110_011000_01011;
const GATE_WIRE = 0b00111_011100_01101;
const ROCK = 0b01010_010100_01101;

function recolor({ color, kind, bone = 0 }: { color: number; kind: number; bone?: number }) {
  const cloud: SplatCloud = {
    count: 1,
    origin: [0, 0, 0],
    step: 1,
    palette: [],
    groups: [],
    placements: [],
    motions: [],
    place: new Uint16Array(4),
    look: new Uint8Array([0, 0, color >> 8, kind * splatPacking.kindStride + bone]),
    light: new Uint8Array([0, 0, 0, color & 255]),
    faces: new Uint32Array(),
  };
  const { look, light } = recolorDimensionCloud(cloud);
  const packed = look[2]! * 256 + light[3]!;
  return { packed, red: (packed >> 11) / 31, green: ((packed >> 5) & 63) / 63, blue: (packed & 31) / 31 };
}

describe("recolorDimensionCloud", () => {
  it("turns the green circuit lines magenta", () => {
    const { red, green, blue } = recolor({ color: GREEN, kind: SplatKind.LIT.value });
    expect(red).toBeGreaterThan(green);
    expect(blue).toBeGreaterThan(green);
  });

  it("keeps the ground grid darker than the lines on the gate", () => {
    const ground = recolor({ color: GROUND_WIRE, kind: SplatKind.LIT.value });
    const gate = recolor({ color: GATE_WIRE, kind: SplatKind.LIT.value });
    expect(ground.red).toBeLessThan(0.75);
    expect(gate.red).toBeGreaterThan(0.95);
  });

  it("turns the portal cyan", () => {
    const { red, green, blue } = recolor({
      color: GREEN,
      kind: SplatKind.GLOW.value,
      bone: mountInfinityBones.portal,
    });
    expect(green).toBeGreaterThan(red);
    expect(blue).toBeGreaterThan(red);
  });

  it("leaves the rock as it is", () => {
    expect(recolor({ color: ROCK, kind: SplatKind.LIT.value }).packed).toBe(ROCK);
  });
});
