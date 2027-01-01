import { describe, expect, it } from "vitest";
import { setupEngine } from "../../engine/testkit/harness.js";
import { settle } from "../../engine/testkit/harness.js";
import type { BoardSpec } from "#api/engine/scenario/types";
import { compiled } from "./BT13-019.js";
import "../BT10/BT10-085.js";

async function playGankoomon(s: ReturnType<typeof setupEngine>): Promise<void> {
  s.state.memory = 10;
  await s.ready();
  expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("gankoomon").instanceId })).toEqual({
    ok: true,
  });
  await settle();
}

describe("BT13-019 Gankoomon", () => {
  it("optionally plays an allowed Sistermon or breeding-area Royal Knight", () => {
    expect(compiled.coverage).toBe("full");
    expect(compiled.residual).toEqual([]);
    expect(compiled.effects.filter((effect) => effect.trigger === "Static")).toEqual([
      { trigger: "Static", actions: [], keywords: [{ keyword: "Blocker", raw: "＜Blocker＞" }] },
    ]);
    for (const effect of compiled.effects.filter((entry) => entry.trigger !== "Static")) {
      expect(effect.keywords).toBeUndefined();
      expect(effect.actions[0]).toMatchObject({
        kind: "PlayWithoutCost",
        from: ["trash", "digivolutionCards"],
        target: {
          filter: {
            controller: "mine",
            kind: ["Digimon"],
            excludeNameOrTrait: [{ tokens: ["Omnimon", "Gankoomon"], match: "nameExact" }],
          },
        },
      });
    }
  });

  it("plays Sistermon Ciel from the trash without paying its cost", async () => {
    const s = setupEngine(
      { 0: { hand: [{ card: "BT13-019", as: "gankoomon" }], trash: [{ card: "BT10-085", as: "ciel" }] } },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    await playGankoomon(s);
    await settle(() => s.state.players[0]!.battleArea.length === 2);
    expect(s.state.players[0]!.trash.some((card) => card.instanceId === s.inst("ciel").instanceId)).toBe(false);
    expect(s.state.players[0]!.battleArea.some((permanent) => permanent.topCard?.cardId === "BT10-085")).toBe(true);
  });

  it("does not play an eligible Sistermon from the opponent's trash", async () => {
    const s = setupEngine(
      {
        0: { hand: [{ card: "BT13-019", as: "gankoomon" }] },
        1: { trash: [{ card: "BT10-085", as: "opponent-ciel" }] },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );

    await playGankoomon(s);

    expect(s.state.players[1]!.trash.some((card) => card.instanceId === s.inst("opponent-ciel").instanceId)).toBe(true);
    expect(s.state.players[0]!.battleArea).toHaveLength(1);
    expect(s.state.players[1]!.battleArea).toHaveLength(0);
  });

  it("offers the same free Sistermon play when it digivolves", async () => {
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: "BT13-016", as: "base" }],
          hand: [{ card: "BT13-019", as: "gankoomon" }],
          trash: [{ card: "BT10-085", as: "ciel" }],
        },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    s.state.memory = 10;
    const baseId = s.inst("base").instanceId;
    await s.ready();
    expect(
      s.engine.applyIntent(0, {
        type: "digivolve",
        permanentId: s.perm("base").permanentId,
        instanceId: s.inst("gankoomon").instanceId,
      }),
    ).toEqual({ ok: true });
    await settle(() => s.state.players[0]!.battleArea.some((permanent) => permanent.topCard.cardId === "BT10-085"));
    await settle(() => !s.state.pendingDecision);
    // Sistermon entered because of this evolution; its evolution watcher was not present
    // when the event occurred, so it cannot retroactively gain 1 memory from it.
    expect(s.state.memory).toBe(5);
    expect(s.perm("base").stack.map((card) => card.instanceId)).toContain(baseId);
  });

  it("may decline an eligible Sistermon play", async () => {
    const s = setupEngine({
      0: { hand: [{ card: "BT13-019", as: "gankoomon" }], trash: [{ card: "BT10-085", as: "ciel" }] },
    });
    const resolving = playGankoomon(s);
    await settle(() => s.state.pendingDecision?.kind === "selectCards");
    const pending = s.state.pendingDecision!;
    expect(
      s.engine.applyIntent(0, {
        type: "respondDecision",
        decisionId: pending.decisionId,
        response: { kind: "selectCards", instanceIds: [] },
      }),
    ).toEqual({ ok: true });
    await resolving;

    expect(s.state.players[0]!.trash.some((card) => card.instanceId === s.inst("ciel").instanceId)).toBe(true);
    expect(s.state.players[0]!.battleArea).toHaveLength(1);
  });

  it("plays a Royal Knight from breeding digivolution cards, including an allowed Omnimon X name (Q2277)", async () => {
    const s = setupEngine(
      {
        0: {
          hand: [{ card: "BT13-019", as: "gankoomon" }],
          breeding: { card: "BT13-007", as: "drasil", under: [{ card: "BT5-111", as: "omnimonX" }] },
        },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    const omnimonXId = s.inst("omnimonX").instanceId;
    await playGankoomon(s);
    await settle(() =>
      s.state.players[0]!.battleArea.some((permanent) => permanent.topCard?.instanceId === omnimonXId),
    );

    expect(s.perm("drasil").stack.some((card) => card.instanceId === omnimonXId)).toBe(false);
  });

  it("does not play excluded Omnimon or Gankoomon cards", async () => {
    const s = setupEngine(
      {
        0: {
          hand: [{ card: "BT13-019", as: "gankoomon" }],
          breeding: {
            card: "BT13-007",
            as: "drasil",
            under: [
              { card: "BT5-086", as: "omnimon" },
              { card: "BT13-019", as: "otherGankoomon" },
            ],
          },
        },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    await playGankoomon(s);
    await settle();
    expect(s.perm("drasil").stack.map((card) => card.instanceId)).toEqual(
      expect.arrayContaining([s.inst("omnimon").instanceId, s.inst("otherGankoomon").instanceId]),
    );
    expect(s.state.players[0]!.battleArea).toHaveLength(1);
  });

  it.each<[string, BoardSpec[0]]>([
    [
      "a Sistermon under a battle-area Digimon",
      { battleArea: [{ card: "BT13-016", under: [{ card: "BT10-085", as: "misplaced" }] }] },
    ],
    [
      "a Sistermon under the breeding-area Digimon",
      { breeding: { card: "BT13-007", under: [{ card: "BT10-085", as: "misplaced" }] } },
    ],
    ["a Royal Knight in the trash", { trash: [{ card: "BT5-111", as: "misplaced" }] }],
    [
      "a Royal Knight under a battle-area Digimon",
      { battleArea: [{ card: "BT13-016", under: [{ card: "BT5-111", as: "misplaced" }] }] },
    ],
  ])("does not play %s", async (_place, seat) => {
    const s = setupEngine(
      { 0: { ...seat, hand: [{ card: "BT13-019", as: "gankoomon" }] } },
      { autoAcceptOptional: true, autoSelectCards: true },
    );

    await playGankoomon(s);

    expect(s.state.players[0]!.battleArea.map(({ topCard }) => topCard.instanceId)).toContain(
      s.inst("gankoomon").instanceId,
    );
    expect(s.state.players[0]!.battleArea.map(({ topCard }) => topCard.instanceId)).not.toContain(
      s.inst("misplaced").instanceId,
    );
  });
});
