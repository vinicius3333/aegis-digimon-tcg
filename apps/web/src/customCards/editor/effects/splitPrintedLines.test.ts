import { expect, it } from "vitest";
import { splitPrintedLines } from "@/customCards/editor/effects/splitPrintedLines";

it("puts each printed sentence with its own timing on a line", () => {
  expect(
    splitPrintedLines("＜Blocker＞ [On Play] Draw 1. [All Turns] [Once Per Turn] Gain 1 memory.\n(Rule) Trait: Harbor"),
  ).toEqual(["＜Blocker＞", "[On Play] Draw 1.", "[All Turns] [Once Per Turn] Gain 1 memory.", "(Rule) Trait: Harbor"]);
});
