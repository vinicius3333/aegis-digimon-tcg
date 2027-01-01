import { describe, expect, it } from "vitest";
import { getTrailStopState } from "@/career/journey/trail/getTrailStopState";
import { TrailStopState } from "@/career/journey/trail/TrailStopState";

describe("getTrailStopState", () => {
  const victories = ["agumon", "palmon"];

  it("marks a beaten rival", () => {
    expect(getTrailStopState({ foeId: "agumon", victories, currentFoeId: "kunemon" })).toBe(
      TrailStopState.BEATEN.value,
    );
  });

  it("marks the next rival as the current stop", () => {
    expect(getTrailStopState({ foeId: "kunemon", victories, currentFoeId: "kunemon" })).toBe(
      TrailStopState.CURRENT.value,
    );
  });

  it("keeps another reachable rival open", () => {
    expect(getTrailStopState({ foeId: "kunemon", victories: [], currentFoeId: "agumon" })).toBe(
      TrailStopState.OPEN.value,
    );
  });

  it("locks the boss until only one other rival of the region is left", () => {
    expect(getTrailStopState({ foeId: "greymon", victories: ["agumon"], currentFoeId: "palmon" })).toBe(
      TrailStopState.LOCKED.value,
    );
    expect(getTrailStopState({ foeId: "greymon", victories, currentFoeId: "kunemon" })).toBe(TrailStopState.OPEN.value);
  });

  it("locks a rival in a closed region", () => {
    expect(getTrailStopState({ foeId: "drimogemon", victories, currentFoeId: "kunemon" })).toBe(
      TrailStopState.LOCKED.value,
    );
  });
});
