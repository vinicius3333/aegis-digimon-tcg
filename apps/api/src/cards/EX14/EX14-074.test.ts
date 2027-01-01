import { describe, expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import type { SeatSpec } from "#api/engine/scenario/types";
import "#api/cards/index";

async function prepare(board: SeatSpec, accept = true) {
  const s = setupEngine(
    { 0: board, 1: { deck: ["BT1-009", "BT1-009"] } },
    { autoAcceptOptional: accept, autoDeclineOptional: !accept, autoSelectCards: true, autoOrderCards: true },
  );
  s.state.memory = 5;
  await s.ready();
  return s;
}

type Setup = Awaited<ReturnType<typeof prepare>>;

const getZones = (s: Setup) => {
  const player = s.state.players[0]!;
  return {
    tops: player.battleArea.map((permanent) => permanent.topCard.cardId),
    hand: player.hand.map((card) => card.cardId),
    trash: player.trash.map((card) => card.cardId),
    deck: player.deck.map((card) => card.cardId),
  };
};

async function startMainPhase(board: SeatSpec, accept = true) {
  const s = await prepare({ battleArea: [{ card: "EX14-074", as: "futre" }], deck: ["BT1-009"], ...board }, accept);
  await advance(s.engine).fire(EffectTiming.StartOfYourMainPhase, s.perm("futre"));
  await settle(() => s.state.pendingDecision === undefined);
  return s;
}

describe("Futre at the start of the main phase", () => {
  it("returns to the deck bottom, then plays Kanata from hand and Gemmon from trash for free", async () => {
    const s = await startMainPhase({ hand: ["BT27-086"], trash: ["EX14-064"] });
    expect(getZones(s)).toEqual({
      tops: ["BT27-086", "EX14-064"],
      hand: [],
      trash: [],
      deck: ["BT1-009", "EX14-074"],
    });
    expect(s.state.memory).toBe(5);
  });

  it("does not activate the played Kanata's own start of main phase effect", async () => {
    const s = await prepare({
      battleArea: [{ card: "EX14-074" }],
      hand: ["BT27-086", "BT1-009"],
      trash: ["EX14-064"],
      deck: Array(4).fill("BT1-009"),
    });
    const turn = s.engine.runOneTurn();
    await advance(s.engine).waitForMainPhase(0);
    await settle();
    expect(getZones(s).tops).toEqual(["BT27-086", "EX14-064"]);
    expect(s.state.memory).toBe(5);
    advance(s.engine).endMainPhaseIfOpen(0);
    await turn;
  });

  it("still plays Gemmon when there is no Kanata in hand", async () => {
    const s = await startMainPhase({ trash: ["BT27-006"], deck: [] });
    expect(getZones(s).tops).toEqual(["BT27-006"]);
  });

  it("leaves Gemmon in the trash while you have a Digimon", async () => {
    const s = await startMainPhase({
      battleArea: [{ card: "EX14-074", as: "futre" }, "BT1-009"],
      hand: ["BT27-086"],
      trash: ["EX14-064"],
    });
    expect(getZones(s)).toMatchObject({ tops: ["BT1-009", "BT27-086"], trash: ["EX14-064"] });
  });

  it("ignores a Digimon in the breeding area", async () => {
    const s = await startMainPhase({ breeding: "BT1-009", trash: ["EX14-064"] });
    expect(getZones(s).tops).toEqual(["EX14-064"]);
  });

  it("ignores cards that only mention the names or share the trait", async () => {
    const hand = ["BT27-088", "EX14-064"];
    const trash = ["BT27-011", "BT27-022", "BT27-086"];
    const s = await startMainPhase({ hand, trash });
    expect(getZones(s)).toEqual({ tops: [], hand, trash, deck: ["BT1-009", "EX14-074"] });
  });

  it("plays nothing when the return cost is declined", async () => {
    const s = await startMainPhase({ hand: ["BT27-086"], trash: ["EX14-064"] }, false);
    expect(getZones(s)).toEqual({ tops: ["EX14-074"], hand: ["BT27-086"], trash: ["EX14-064"], deck: ["BT1-009"] });
  });
});

describe("Futre on play", () => {
  it.each(["EX14-064", "BT27-022", "BT27-086"])(
    "adds the [ALYSION] card %s and returns the rest to the deck bottom",
    async (match) => {
      const s = await prepare({
        hand: [{ card: "EX14-074", as: "futre" }],
        deck: ["BT1-010", match, "BT1-011", "BT1-020"],
      });
      expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("futre").instanceId })).toEqual({
        ok: true,
      });
      await settle(() => getZones(s).hand.length === 1);
      await settle();
      const { tops, hand, deck } = getZones(s);
      expect(tops).toEqual(["EX14-074"]);
      expect(hand).toEqual([match]);
      expect(deck[0]).toBe("BT1-020");
      expect(deck.toSorted()).toEqual(["BT1-010", "BT1-011", "BT1-020"]);
      expect(s.state.memory).toBe(2);
    },
  );

  it("adds only 1 card, from the top 3", async () => {
    const s = await prepare({
      battleArea: [{ card: "EX14-074", as: "futre" }],
      deck: ["BT1-010", "EX14-064", "BT27-022", "BT27-086"],
    });
    await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("futre"));
    expect(getZones(s).hand).toHaveLength(1);
    expect(getZones(s).deck).toHaveLength(3);
    expect(getZones(s).deck[0]).toBe("BT27-086");
  });

  it("adds nothing when no revealed card has the [ALYSION] trait", async () => {
    const s = await prepare({
      battleArea: [{ card: "EX14-074", as: "futre" }],
      deck: ["BT1-010", "EX14-013", "BT1-009", "EX14-064"],
    });
    await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("futre"));
    expect(getZones(s).hand).toEqual([]);
    expect(getZones(s).deck[0]).toBe("EX14-064");
  });
});

it("plays Futre from security for free", async () => {
  const s = await prepare({ security: [{ card: "EX14-074", as: "security" }], deck: Array(4).fill("BT1-009") });
  await advance(s.engine).fireForInstance(EffectTiming.Security, s.inst("security"));
  await settle(() => s.state.players[0]!.battleArea.length === 1);
  expect(getZones(s).tops).toEqual(["EX14-074"]);
  expect(s.state.players[0]!.security).toHaveLength(0);
  expect(s.state.memory).toBe(5);
});
