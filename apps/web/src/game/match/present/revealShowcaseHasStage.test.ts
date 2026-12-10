import { describe, expect, it } from "vitest";
import type { SecurityClashScene } from "../../securityClash";
import { revealShowcaseHasStage } from "./revealShowcaseHasStage";

const scene = {} as SecurityClashScene;

describe("revealShowcaseHasStage", () => {
  it("gives the reveal row the centre when no security card holds it", () => {
    expect(revealShowcaseHasStage(null)).toBe(true);
    expect(revealShowcaseHasStage({ key: 1, scene, docked: true })).toBe(true);
    expect(revealShowcaseHasStage({ key: 1, scene, exited: true })).toBe(true);
  });

  it("keeps the reveal row off a security card still held in the centre", () => {
    expect(revealShowcaseHasStage({ key: 1, scene })).toBe(false);
  });
});
