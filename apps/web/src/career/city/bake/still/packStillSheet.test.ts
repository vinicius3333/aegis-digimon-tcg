import { describe, expect, it } from "vitest";
import { packStillSheet } from "@/career/city/bake/still/packStillSheet";

const sizes = [
  { width: 900, height: 40 },
  { width: 1200, height: 300 },
  { width: 700, height: 120 },
  { width: 60, height: 500 },
];

describe("packStillSheet", () => {
  it("places every layer inside the sheet without overlap", () => {
    const { spots, width, height } = packStillSheet(sizes);
    const rooms = spots.map((spot, index) => ({ ...spot, ...sizes[index]! }));
    for (const [index, room] of rooms.entries()) {
      expect(room.x + room.width).toBeLessThanOrEqual(width);
      expect(room.y + room.height).toBeLessThanOrEqual(height);
      for (const other of rooms.slice(index + 1)) {
        const isApart =
          room.x + room.width <= other.x ||
          other.x + other.width <= room.x ||
          room.y + room.height <= other.y ||
          other.y + other.height <= room.y;
        expect(isApart).toBe(true);
      }
    }
  });
});
