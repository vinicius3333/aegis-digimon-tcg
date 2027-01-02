import { describe, expect, it } from "vitest";
import { TrailSceneTheme } from "@/career/journey/trail/TrailSceneTheme";
import { frostLight } from "@/career/standee/frostLight";
import { getStandeeLight } from "@/career/standee/getStandeeLight";

describe("getStandeeLight", () => {
  it.each([TrailSceneTheme.DAY, TrailSceneTheme.DUSK])(
    "keeps a locked and selected blank from burning out to white in $value",
    ({ cardLight }) => {
      const light = cardLight * frostLight;
      const selected = getStandeeLight({ light, selectedShare: 1 });
      expect(selected).toBeLessThanOrEqual(1);
      expect(selected).toBeGreaterThanOrEqual(getStandeeLight({ light, selectedShare: 0 }));
    },
  );

  it("dims a figure that is not selected", () => {
    expect(getStandeeLight({ light: 1, selectedShare: 0 })).toBeLessThan(
      getStandeeLight({ light: 1, selectedShare: 1 }),
    );
  });
});
