import { describe, expect, it } from "vitest";
import { twoRowsFit } from "./twoRowsFit";

describe("twoRowsFit", () => {
  it("keeps readable rows when a wide screen allows much larger side-by-side cards", () => {
    expect(twoRowsFit({ stackedWidth: 111, sideBySideWidth: 140, coarsePointer: false })).toBe(true);
    expect(twoRowsFit({ stackedWidth: 85, sideBySideWidth: 124, coarsePointer: false })).toBe(true);
  });

  it("requires 84px for a pointer when one row would draw larger cards", () => {
    expect(twoRowsFit({ stackedWidth: 84, sideBySideWidth: 84, coarsePointer: false })).toBe(true);
    expect(twoRowsFit({ stackedWidth: 83, sideBySideWidth: 84, coarsePointer: false })).toBe(false);
  });

  it("lowers the floor to 64px for a coarse pointer", () => {
    expect(twoRowsFit({ stackedWidth: 64, sideBySideWidth: 76, coarsePointer: true })).toBe(true);
    expect(twoRowsFit({ stackedWidth: 63, sideBySideWidth: 76, coarsePointer: true })).toBe(false);
    expect(twoRowsFit({ stackedWidth: 70, sideBySideWidth: 76, coarsePointer: false })).toBe(false);
  });

  it("keeps two rows below the floor when one row would draw smaller cards", () => {
    expect(twoRowsFit({ stackedWidth: 76, sideBySideWidth: 70, coarsePointer: false })).toBe(true);
    expect(twoRowsFit({ stackedWidth: 76, sideBySideWidth: 77, coarsePointer: false })).toBe(false);
  });
});
