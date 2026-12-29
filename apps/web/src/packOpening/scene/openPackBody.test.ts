import { describe, expect, it } from "vitest";
import { buildPackSheets } from "@/packOpening/scene/buildPackSheets";
import { openPackBody } from "@/packOpening/scene/openPackBody";
import { PACK_SHAPE } from "@/packOpening/scene/packShape";

function getMouthGap(progress: number | undefined): number {
  const { bodyFront, bodyBack } = buildPackSheets();
  const front = bodyFront.clone();
  const back = bodyBack.clone();
  if (progress !== undefined) {
    openPackBody({ geometry: front, rest: bodyFront, facing: 1, progress });
    openPackBody({ geometry: back, rest: bodyBack, facing: -1, progress });
  }
  const middleOfMouth = front.getAttribute("position").count - 1 - PACK_SHAPE.columns / 2;
  return front.getAttribute("position").getZ(middleOfMouth) - back.getAttribute("position").getZ(middleOfMouth);
}

describe("openPackBody", () => {
  it("keeps the sealed shape until the tear starts and then opens the mouth for the cards", () => {
    const sealedGap = getMouthGap(undefined);

    expect(getMouthGap(0)).toBe(sealedGap);
    expect(getMouthGap(1)).toBeGreaterThan(sealedGap * 4);
  });
});
