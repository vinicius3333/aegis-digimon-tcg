import { describe, expect, it } from "vitest";
import { buildPackSheets } from "@/packOpening/scene/buildPackSheets";
import { peelPackStrip } from "@/packOpening/scene/peelPackStrip";

describe("peelPackStrip", () => {
  it("moves the torn half and leaves the rest of the strip sealed", () => {
    const rest = buildPackSheets().stripFront;
    const geometry = rest.clone();

    peelPackStrip({ geometry, rest, progress: 0.5 });

    const before = rest.getAttribute("position");
    const after = geometry.getAttribute("position");
    for (let index = 0; index < before.count; index += 1) {
      const moved =
        before.getX(index) !== after.getX(index) ||
        before.getY(index) !== after.getY(index) ||
        before.getZ(index) !== after.getZ(index);
      expect(moved).toBe(before.getX(index) < 0);
    }
  });
});
