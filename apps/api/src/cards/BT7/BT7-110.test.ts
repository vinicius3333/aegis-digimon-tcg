import { describe, expect, it } from "vitest";
import { setupEngine, settle } from "../../engine/testkit/harness.js";
import "./BT7-110.js";

describe("BT7-110 Evolution Ancient", () => {
  it("digivolves a level 4 Hybrid into a same-color Ten Warriors card while ignoring level", async () => {
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: "BT7-021", as: "kumamon" }],
          hand: [
            { card: "BT7-110", as: "option" },
            { card: "BT7-030", as: "ancient" },
          ],
        },
      },
      { autoSelectCards: true },
    );
    s.state.memory = 8;
    await s.ready();

    expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("option").instanceId })).toEqual({
      ok: true,
    });
    await settle(() => s.perm("kumamon").topCard.instanceId === s.inst("ancient").instanceId);

    expect(s.perm("kumamon").topCard.instanceId).toBe(s.inst("ancient").instanceId);
    expect(s.state.memory).toBe(3);
  });

  it("leaves the Digimon and the hand unchanged when the player declines to digivolve", async () => {
    const s = setupEngine({
      0: {
        battleArea: [{ card: "BT7-021", as: "kumamon" }],
        hand: [
          { card: "BT7-110", as: "option" },
          { card: "BT7-030", as: "ancient" },
        ],
      },
    });
    s.state.memory = 8;
    await s.ready();

    expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("option").instanceId })).toEqual({
      ok: true,
    });
    await settle(() => s.state.pendingDecision?.kind === "selectCards");
    expect(
      s.engine.applyIntent(0, {
        type: "respondDecision",
        decisionId: s.state.pendingDecision!.decisionId,
        response: { kind: "selectCards", instanceIds: [] },
      }),
    ).toEqual({ ok: true });
    await settle(() => s.state.players[0]!.trash.some((card) => card.instanceId === s.inst("option").instanceId));

    expect(s.state.pendingDecision).toBeUndefined();
    expect(s.perm("kumamon").topCard.cardId).toBe("BT7-021");
    expect(s.state.players[0]!.hand.map((card) => card.instanceId)).toEqual([s.inst("ancient").instanceId]);
    expect(s.state.memory).toBe(8);
  });

  it("does not offer an off-color Ten Warriors card", async () => {
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: "BT7-021", as: "kumamon" }],
          hand: [
            { card: "BT7-110", as: "option" },
            { card: "BT7-042", as: "offColorAncient" },
          ],
        },
      },
      { autoSelectCards: true },
    );
    s.state.memory = 8;
    await s.ready();

    expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("option").instanceId })).toEqual({
      ok: true,
    });
    await settle(() => s.state.players[0]!.trash.some((card) => card.instanceId === s.inst("option").instanceId));

    expect(s.perm("kumamon").topCard.cardId).toBe("BT7-021");
    expect(s.state.players[0]!.hand.some((card) => card.instanceId === s.inst("offColorAncient").instanceId)).toBe(
      true,
    );
  });
});

describe("BT7-110 Evolution Ancient — KB Q&A rulings", () => {
  it("can be used without a white Digimon or Tamer while a Digimon with [Hybrid] in its traits is in play (Q1677)", async () => {
    const setupWith = async (battleCard: string) => {
      const s = setupEngine(
        {
          0: {
            battleArea: [{ card: battleCard, as: "blueDigimon" }],
            hand: [{ card: "BT7-110", as: "option" }],
          },
        },
        { autoSelectCards: true },
      );
      s.state.memory = 3;
      await s.ready();
      return s;
    };

    const withoutHybrid = await setupWith("AD1-010");
    expect(
      withoutHybrid.engine.applyIntent(0, { type: "playCard", instanceId: withoutHybrid.inst("option").instanceId }).ok,
    ).toBe(false);
    expect(withoutHybrid.state.players[0]!.hand.map(({ cardId }) => cardId)).toEqual(["BT7-110"]);

    const withHybrid = await setupWith("BT7-021");
    expect(
      withHybrid.engine.applyIntent(0, { type: "playCard", instanceId: withHybrid.inst("option").instanceId }),
    ).toEqual({ ok: true });
    await settle(() =>
      withHybrid.state.players[0]!.trash.some(({ instanceId }) => instanceId === withHybrid.inst("option").instanceId),
    );
    expect(withHybrid.state.players[0]!.hand).toHaveLength(0);
  });
});
