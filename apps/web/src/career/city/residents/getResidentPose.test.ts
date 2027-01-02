import { describe, expect, it } from "vitest";
import { getResidentPose } from "@/career/city/residents/getResidentPose";

const times = Array.from({ length: 240 }, (_, index) => index / 10);

describe("getResidentPose", () => {
  it("stays on the ground most of the time and hops now and then", () => {
    const lifts = times.map((time) => getResidentPose({ time, phase: 0.3, cheeredAt: undefined }).lift);
    expect(Math.min(...lifts)).toBe(0);
    expect(Math.max(...lifts)).toBeGreaterThan(0.1);
    expect(lifts.filter((lift) => lift === 0).length).toBeGreaterThan(times.length * 0.8);
  });

  it("jumps higher right after a tap and then settles", () => {
    const readLift = (time: number) => getResidentPose({ time, phase: 0.5, cheeredAt: 10 }).lift;
    expect(readLift(10.2)).toBeGreaterThan(0.5);
    expect(readLift(11)).toBe(0);
  });
});
