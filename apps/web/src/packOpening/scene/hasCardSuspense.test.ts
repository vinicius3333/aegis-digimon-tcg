import { describe, expect, it } from "vitest";
import { getCardFinish } from "@/design/webglCard/getCardFinish";
import { hasCardSuspense } from "@/packOpening/scene/hasCardSuspense";

describe("hasCardSuspense", () => {
  it("holds a Super Rare and better, and turns the rest at once", () => {
    const held = ["C", "U", "R", "SR", "SEC"].filter((rarity) => hasCardSuspense(getCardFinish({ rarity })));
    expect(held).toEqual(["SR", "SEC"]);
  });
});
