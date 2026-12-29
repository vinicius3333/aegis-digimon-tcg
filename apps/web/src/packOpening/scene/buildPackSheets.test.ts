import { describe, expect, it } from "vitest";
import { buildPackSheets } from "@/packOpening/scene/buildPackSheets";
import { PACK_SHAPE } from "@/packOpening/scene/packShape";

const POINTS_PER_ROW = PACK_SHAPE.columns + 1;

describe("buildPackSheets", () => {
  it("joins the strip and the body along the whole tear line before the pack opens", () => {
    const sheets = buildPackSheets();
    const pairs = [
      [sheets.stripFront, sheets.bodyFront],
      [sheets.stripBack, sheets.bodyBack],
    ] as const;

    for (const [strip, body] of pairs) {
      const stripEdge = strip.getAttribute("position").array.slice(0, POINTS_PER_ROW * 3);
      const bodyEdge = body.getAttribute("position").array.slice(-POINTS_PER_ROW * 3);
      expect(Array.from(stripEdge)).toEqual(Array.from(bodyEdge));
    }
  });
});
