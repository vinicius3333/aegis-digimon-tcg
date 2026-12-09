import { describe, expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import { advance } from "#api/engine/testkit/advance";
import { observe } from "#api/engine/testkit/observe";
import "#api/cards/index";

const vanillaDeck = Array(10).fill("BT1-009");

function opponentBoard(s: ReturnType<typeof setupEngine>) {
  return s.state.players[1]!.battleArea.map((permanent) => permanent.topCard.cardId);
}

describe("EX14-055 Beelzemon", () => {
  it("trashes 3, de-digivolves every opposing Digimon and the deck trash deletes up to 2 level 4 or lower", async () => {
    const s = setupEngine(
      {
        0: { battleArea: [{ card: "EX14-055", as: "source" }], deck: vanillaDeck },
        1: {
          battleArea: [
            { card: "BT1-080", as: "titamon", under: ["BT1-020"] },
            { card: "BT1-015", as: "greymon" },
            { card: "BT1-009", as: "monodramon" },
            { card: "BT1-020", as: "groundramon" },
          ],
        },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    await s.ready();
    await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("source"));
    await settle();

    expect(s.state.players[0]!.deck).toHaveLength(7);
    expect(s.state.players[0]!.trash).toHaveLength(3);
    expect(opponentBoard(s)).toEqual(["BT1-020", "BT1-020"]);
    expect(observe(s.engine).isRestricted(s.perm("source"), "attackTargetChange")).toBe(false);
  });

  it("adds 1 to the level maximum for every 10 cards in the trash and locks the attack target", async () => {
    const s = setupEngine(
      {
        0: { battleArea: [{ card: "EX14-055", as: "source" }], deck: vanillaDeck, trash: Array(7).fill("BT1-009") },
        1: {
          battleArea: [
            { card: "BT1-020", as: "groundramon" },
            { card: "BT1-080", as: "titamon" },
          ],
        },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    await s.ready();
    await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("source"));
    await settle();

    expect(s.state.players[0]!.trash).toHaveLength(10);
    expect(opponentBoard(s)).toEqual(["BT1-080"]);
    expect(observe(s.engine).isRestricted(s.perm("source"), "attackTargetChange")).toBe(true);
  });

  it("lets the player decline the deletion", async () => {
    const s = setupEngine(
      {
        0: { battleArea: [{ card: "EX14-055", as: "source" }], deck: vanillaDeck },
        1: { battleArea: [{ card: "BT1-009" }] },
      },
      { autoDeclineOptional: true, autoSelectCards: true },
    );
    await s.ready();
    await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("source"));
    await settle();

    expect(s.state.players[0]!.trash).toHaveLength(3);
    expect(opponentBoard(s)).toEqual(["BT1-009"]);
  });

  it("shares one use per turn across On Play, When Digivolving and When Attacking", async () => {
    const s = setupEngine(
      {
        0: { battleArea: [{ card: "EX14-055", as: "source" }], deck: vanillaDeck },
        1: { battleArea: [{ card: "BT1-080", under: ["BT1-020", "BT1-015"] }] },
      },
      { autoDeclineOptional: true, autoSelectCards: true },
    );
    await s.ready();
    await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("source"));
    await settle();
    await advance(s.engine).fire(EffectTiming.OnUseAttack, s.perm("source"));
    await settle();

    expect(s.state.players[0]!.trash).toHaveLength(3);
    expect(s.state.players[1]!.battleArea[0]!.stack).toHaveLength(1);
  });

  it("deletes when another effect trashes from the deck", async () => {
    const s = setupEngine(
      {
        0: {
          battleArea: [
            { card: "EX14-055", as: "source" },
            { card: "BT8-079", as: "miller" },
          ],
          deck: vanillaDeck,
        },
        1: { battleArea: [{ card: "BT1-009" }] },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    await s.ready();
    await advance(s.engine).fire(EffectTiming.WhenDigivolving, s.perm("miller"));
    await settle();

    expect(s.state.players[0]!.trash.length).toBeGreaterThanOrEqual(1);
    expect(opponentBoard(s)).toEqual([]);
  });

  it("deletes only once per turn when the deck is trashed again", async () => {
    const s = setupEngine(
      {
        0: {
          battleArea: [
            { card: "EX14-055", as: "source" },
            { card: "BT8-079", as: "miller" },
          ],
          deck: vanillaDeck,
        },
        1: {
          battleArea: [{ card: "BT1-009" }, { card: "BT1-009" }, { card: "BT1-009" }],
        },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    await s.ready();
    await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("source"));
    await settle();
    expect(opponentBoard(s)).toHaveLength(1);

    await advance(s.engine).fire(EffectTiming.WhenDigivolving, s.perm("miller"));
    await settle();
    expect(s.state.players[0]!.trash).toHaveLength(5);
    expect(opponentBoard(s)).toHaveLength(1);
  });

  async function digivolveFromImpmon(trashSize: number) {
    const s = setupEngine({
      0: {
        battleArea: [{ card: "BT2-068", as: "impmon" }],
        hand: [{ card: "EX14-055", as: "beelzemon" }],
        deck: vanillaDeck,
        trash: Array(trashSize).fill("BT1-009"),
      },
    });
    s.state.memory = 5;
    await s.ready();
    const result = s.engine.applyIntent(0, {
      type: "digivolve",
      permanentId: s.perm("impmon").permanentId,
      instanceId: s.inst("beelzemon").instanceId,
    });
    return { s, result };
  }

  it("refuses the Lv.3 Impmon digivolution with 9 cards in the trash", async () => {
    const { result } = await digivolveFromImpmon(9);
    expect(result.ok).toBe(false);
  });

  it("digivolves from a Lv.3 Impmon for 4 with 10 cards in the trash", async () => {
    const { s, result } = await digivolveFromImpmon(10);
    expect(result.ok).toBe(true);
    await settle(() => s.state.memory === 1);
    expect(s.perm("impmon").topCard.cardId).toBe("EX14-055");
  });

  it("plays a Lv.3 Impmon from its digivolution cards when an effect would remove it", async () => {
    const s = setupEngine(
      {
        0: { battleArea: [{ card: "EX14-055", as: "host", under: [{ card: "BT2-068", as: "impmon" }, "BT1-020"] }] },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    await s.ready();
    expect(observe(s.engine).hasKeyword(s.perm("host"), "Decode")).toBe(true);
    expect(observe(s.engine).hasKeyword(s.perm("host"), "Execute")).toBe(true);
    const impmonId = s.inst("impmon").instanceId;

    expect(await advance(s.engine).verb.deletePermanent([s.perm("host").permanentId], "byEffect")).toBe(1);
    await settle(() => s.state.players[0]!.battleArea.some((permanent) => permanent.topCard.instanceId === impmonId));
    expect(s.state.players[0]!.battleArea.map((permanent) => permanent.topCard.instanceId)).toEqual([impmonId]);
  });
});
