import type { Permanent } from "@aegis/shared";
import { describe, expect, it } from "vitest";
import { buildArenaCardUrls } from "@/game/arena3d/field/buildArenaCardUrls";
import { buildArenaFieldCards } from "@/game/arena3d/field/buildArenaFieldCards";

const BACK_URL = "/sleeve.png";

function card(cardId: string) {
  return { instanceId: cardId, cardId, artId: "", faceUp: true };
}

function urls(cardId: string) {
  return buildArenaCardUrls({ cardId, artId: "", faceUp: true, backUrl: BACK_URL });
}

function build(stack: string[]) {
  const permanent = {
    permanentId: "p1",
    topCard: card("BT1-084"),
    stack: stack.map(card),
    linked: [],
  } as unknown as Permanent;
  return buildArenaFieldCards({ permanents: [permanent], backUrl: BACK_URL }).get("p1")!;
}

describe("buildArenaFieldCards", () => {
  it("draws the sources nearest the top card first", () => {
    const field = build(["BT1-001", "BT1-010", "BT1-020", "BT1-030"]);
    expect(field.sourceUrls).toEqual([urls("BT1-030"), urls("BT1-020"), urls("BT1-010")]);
  });

  it("keeps the card a digivolution covered for the held showcase", () => {
    expect(build(["BT1-010", "BT1-020"]).previousTopUrls).toEqual(urls("BT1-020"));
    expect(build([]).previousTopUrls).toBeUndefined();
  });
});
