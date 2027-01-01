import { afterEach, describe, expect, it } from "vitest";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import { CardColor } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import { syntheticDefinitions } from "#api/engine/testkit/syntheticDefinitions";
import type { SeatSpec } from "#api/engine/scenario/types";
import "#api/cards/index";

const withoutGemmonText = "TEST-WHITE-CHAMPION";
afterEach(() => {
  syntheticDefinitions.delete(withoutGemmonText);
});

async function digivolve(board: SeatSpec, useAlternateCost = false) {
  const s = setupEngine({ 0: { deck: ["BT1-009", "BT1-009"], ...board } }, { autoSelectCards: true });
  s.state.memory = 5;
  await s.ready();
  const host = s.perm("base");
  const result = s.engine.applyIntent(0, {
    type: "digivolve",
    permanentId: host.permanentId,
    instanceId: s.inst("next").instanceId,
    useAlternateCost,
  });
  await settle();
  return { s, host, accepted: result.ok };
}

async function deleteHost(hand: string[], accept = true) {
  const s = setupEngine(
    {
      0: { battleArea: [{ card: "BT27-011", as: "host", under: ["EX14-064"] }], hand, deck: Array(4).fill("BT1-009") },
    },
    { autoSelectCards: true, autoAcceptOptional: accept, autoDeclineOptional: !accept },
  );
  s.state.memory = 5;
  await s.ready();
  await advance(s.engine).verb.deletePermanent([s.perm("host").permanentId], "byEffect");
  await settle(() => s.state.pendingDecision === undefined);
  const player = s.state.players[0]!;
  return {
    memory: s.state.memory,
    tops: player.battleArea.map((permanent) => permanent.topCard.cardId),
    hand: player.hand.map((card) => card.cardId),
    trash: player.trash.map((card) => card.cardId),
  };
}

describe("white Gemmon", () => {
  it.each(["BT1-003", "BT9-003"])("rejects %s, which is not exactly [Tokomon]", async (base) => {
    const { s, host, accepted } = await digivolve(
      { breeding: { card: base, as: "base" }, hand: [{ card: "EX14-064", as: "next" }] },
      true,
    );
    expect(accepted).toBe(false);
    expect(host.topCard.cardId).toBe(base);
    expect(s.state.memory).toBe(5);
  });

  it("digivolves into a Digimon with [Gemmon] in its text for 1 less", async () => {
    const { s, host, accepted } = await digivolve(
      { battleArea: [{ card: "EX14-064", as: "base" }], hand: [{ card: "BT27-011", as: "next" }] },
      true,
    );
    expect(accepted).toBe(true);
    expect(host.topCard.cardId).toBe("BT27-011");
    expect(host.stack.map((card) => card.cardId)).toEqual(["EX14-064"]);
    expect(s.state.memory).toBe(4);
  });

  it("pays full cost while it is in the breeding area", async () => {
    const { s, host, accepted } = await digivolve(
      { breeding: { card: "EX14-064", as: "base" }, hand: [{ card: "BT27-011", as: "next" }] },
      true,
    );
    expect(accepted).toBe(true);
    expect(host.topCard.cardId).toBe("BT27-011");
    expect(s.state.memory).toBe(3);
  });

  it("pays full cost into an [ALYSION] Digimon without [Gemmon] in its text", async () => {
    syntheticDefinitions.set(withoutGemmonText, {
      ...getCardDefinition("BT1-014")!,
      cardId: withoutGemmonText,
      types: ["ALYSION"],
      evoCosts: [{ level: 3, color: CardColor.White, memoryCost: 2 }],
    });
    const { s, host, accepted } = await digivolve({
      battleArea: [{ card: "EX14-064", as: "base" }],
      hand: [{ card: withoutGemmonText, as: "next" }],
    });
    expect(accepted).toBe(true);
    expect(host.topCard.cardId).toBe(withoutGemmonText);
    expect(s.state.memory).toBe(3);
  });

  it("does not reduce another Digimon's digivolution", async () => {
    const { s, accepted } = await digivolve(
      {
        battleArea: [{ card: "EX14-064" }, { card: "BT27-006", as: "base" }],
        hand: [{ card: "BT27-011", as: "next" }],
      },
      true,
    );
    expect(accepted).toBe(true);
    expect(s.state.memory).toBe(3);
  });

  it("does not inherit the cost reduction", async () => {
    const { s, accepted } = await digivolve(
      {
        battleArea: [{ card: "BT27-011", as: "base", under: ["EX14-064"] }],
        hand: [{ card: "BT27-014", as: "next" }],
      },
      true,
    );
    expect(accepted).toBe(true);
    expect(s.state.memory).toBe(2);
  });
});

describe("white Gemmon inherited effect", () => {
  it.each(["EX14-064", "BT27-006", "EX14-074"])("plays %s from hand for free on deletion", async (card) => {
    const result = await deleteHost([card]);
    expect(result.tops).toEqual([card]);
    expect(result.hand).toEqual([]);
    expect(result.memory).toBe(5);
    expect(result.trash.toSorted()).toEqual(["BT27-011", "EX14-064"]);
  });

  it("plays only 1 card when both names are in hand", async () => {
    const result = await deleteHost(["EX14-064", "EX14-074"]);
    expect(result.tops).toHaveLength(1);
    expect(result.hand).toHaveLength(1);
  });

  it("ignores cards that only mention [Gemmon] or share the trait", async () => {
    const hand = ["BT27-011", "BT27-086", "BT27-022"];
    const result = await deleteHost(hand);
    expect(result.tops).toEqual([]);
    expect(result.hand).toEqual(hand);
  });

  it("may be declined", async () => {
    const result = await deleteHost(["EX14-064"], false);
    expect(result.tops).toEqual([]);
    expect(result.hand).toEqual(["EX14-064"]);
  });
});
