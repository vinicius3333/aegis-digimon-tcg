import { describe, expect, it } from "vitest";
import { handSizeOf } from "./handSizeOf";

const layout = { portraitArena: true, handCardWidth: 88, handMinExposure: 44 };
const sizeOf = (overrides: Partial<Parameters<typeof handSizeOf>[0]> = {}) =>
  handSizeOf({ layout, picking: false, available: true, enlarged: false, ...overrides });

describe("hand size", () => {
  it("starts compact on the portrait board", () => {
    expect(sizeOf()).toMatchObject({ dockCardWidth: 56, cardWidth: 56, minExposure: 26, compact: true });
  });

  it.each([{ enlarged: true }, { picking: true }])("grows the cards but not the dock: %o", (overrides) => {
    expect(sizeOf(overrides)).toMatchObject({
      dockCardWidth: 56,
      cardWidth: 106,
      minExposure: 56,
      compact: false,
      enlarged: true,
    });
  });

  it("never buries the centre of an enlarged card", () => {
    const { cardWidth, minExposure } = sizeOf({ enlarged: true });
    expect(minExposure).toBeGreaterThan(cardWidth / 2);
  });

  it("keeps a compact card wide enough for a finger", () => {
    expect(sizeOf({ layout: { ...layout, handCardWidth: 52 } }).cardWidth).toBe(44);
  });

  it.each([{ available: false }, { layout: { ...layout, portraitArena: false } }])(
    "leaves other hands at their size: %o",
    (overrides) => {
      expect(sizeOf({ ...overrides, enlarged: true })).toMatchObject({
        dockCardWidth: 88,
        cardWidth: 88,
        compact: false,
        enlarged: false,
      });
    },
  );
});
