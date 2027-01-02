import { describe, expect, it } from "vitest";
import { CARD_DIMENSIONS } from "@/design/webglCard/cardDimensions";
import { getSoloStageLayout } from "@/packOpening/scene/getSoloStageLayout";
import { PACK_SHAPE } from "@/packOpening/scene/packShape";

const HALF_VIEW_TANGENT = Math.tan((20 * Math.PI) / 180);

describe("getSoloStageLayout", () => {
  it.each([
    ["phone", 0.6],
    ["landscape phone", 2.6],
    ["desktop", 1.8],
  ])("keeps the pack and the focused card inside the stage on a %s", (_, aspect) => {
    const layout = getSoloStageLayout({ aspect, cardCount: 12 });
    const packRoom = 2 * HALF_VIEW_TANGENT * (layout.cameraPosition[2] - layout.chargePosition[2]);
    const cardRoom = 2 * HALF_VIEW_TANGENT * (layout.cameraPosition[2] - layout.focusPosition[2]);

    expect(layout.restScale * PACK_SHAPE.height).toBeLessThanOrEqual(packRoom);
    expect(layout.restScale * PACK_SHAPE.width).toBeLessThanOrEqual(packRoom * aspect);
    expect(layout.focusScale * CARD_DIMENSIONS.height).toBeLessThanOrEqual(cardRoom);
    expect(layout.focusScale * CARD_DIMENSIONS.width).toBeLessThanOrEqual(cardRoom * aspect);
  });
});
