import type { SuggestCustomScriptRequest } from "@aegis/shared/customCards/CustomScriptSuggestionContracts";
import { CardColor, CardKind } from "@aegis/shared/schema/enums";
import { beforeAll, describe, expect, it } from "vitest";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";
import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";
import { suggestScript } from "#api/customCards/suggestion/suggestScript";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
import { advance } from "#api/engine/testkit/advance";
import { observe } from "#api/engine/testkit/observe";
import { setupCustomScriptMatch } from "#api/engine/testkit/setupCustomScriptMatch";
import "#api/cards/index";

let index: SuggestionIndex;

beforeAll(async () => {
  index = await getSuggestionIndex();
}, 120_000);

async function readCard(request: SuggestCustomScriptRequest) {
  const { isComplete, script } = await suggestScript({ index, request });
  expect(isComplete).toBe(true);
  return { ...request, ...(JSON.parse(script ?? "{}") as ScriptPiece) };
}

const tamer = { kind: CardKind.Tamer, dp: undefined, level: undefined };
const harbor = { types: ["Harbor"], level: 3, dp: 3000, colors: [CardColor.Red] };
const stranger = { types: ["Stranger"], level: 4, dp: 5000 };

describe("effects written the way players write them, in a real match", () => {
  it.each([
    { hand: 1, autoDeclineOptional: false, drawn: 2 },
    { hand: 1, autoDeclineOptional: true, drawn: 0 },
    { hand: 0, autoDeclineOptional: false, drawn: 0 },
  ])(
    "draws $drawn when the first half of 'If you do' has $hand cards to pay, declined $autoDeclineOptional",
    async ({ hand, autoDeclineOptional, drawn }) => {
      const source = await readCard({
        effectText: "[On Play] You may trash 1 card in your hand. If you do, draw 2 cards.",
      });
      const match = setupCustomScriptMatch({
        autoDeclineOptional,
        cards: { source, stranger },
        board: (ids) => ({
          0: {
            hand: [{ card: ids.source, as: "play" }, ...Array<string>(hand).fill(ids.stranger)],
            deck: Array<string>(4).fill(ids.stranger),
          },
          1: {},
        }),
      });
      await match.play("play");
      const [player] = match.state.players;
      expect(player!.deck).toHaveLength(4 - drawn);
      expect(player!.trash).toHaveLength(drawn > 0 ? 1 : 0);
    },
  );

  it("gives Rush only to the Digimon that the effect played", async () => {
    const source = await readCard({
      effectText:
        "[On Play] You may play 1 [Harbor] trait Digimon card from your hand without paying the cost. The Digimon played by this effect gains Rush this turn.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, harbor },
      board: (ids) => ({
        0: { battleArea: [{ card: ids.harbor, as: "waiting" }], hand: [{ card: ids.source, as: "play" }, ids.harbor] },
        1: {},
      }),
    });
    await match.play("play");
    const { battleArea } = match.state.players[0]!;
    const waiting = match.perm("waiting");
    const played = battleArea.filter(
      ({ topCard, permanentId }) => topCard.cardId === match.cardIds.harbor && permanentId !== waiting.permanentId,
    );
    expect(played.map((permanent) => observe(match.engine).hasKeyword(permanent, "Rush"))).toEqual([true]);
    expect(observe(match.engine).hasKeyword(waiting, "Rush")).toBe(false);
  });

  it.each([
    { own: 0, opponent: 2, deleted: 1 },
    { own: 0, opponent: 1, deleted: 0 },
    { own: 2, opponent: 2, deleted: 0 },
  ])("deletes $deleted with $own other Digimon against $opponent", async ({ own, opponent, deleted }) => {
    const source = await readCard({
      effectText: "[On Play] If your opponent has more Digimon than you, delete one of your opponent's Digimon.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, stranger },
      board: (ids) => ({
        0: { battleArea: Array<string>(own).fill(ids.stranger), hand: [{ card: ids.source, as: "play" }] },
        1: { battleArea: Array<string>(opponent).fill(ids.stranger) },
      }),
    });
    await match.play("play");
    expect(match.state.players[1]!.trash).toHaveLength(deleted);
  });

  it("checks a shared condition once, before its first action changes the hand", async () => {
    const source = await readCard({
      effectText: "[On Play] If you have 3 or fewer cards in your hand, draw 1 card and gain 1 memory.",
    });
    const match = setupCustomScriptMatch({
      cards: { source: { ...source, playCost: 3 }, stranger },
      board: (ids) => ({
        0: {
          hand: [{ card: ids.source, as: "play" }, ...Array<string>(3).fill(ids.stranger)],
          deck: Array<string>(4).fill(ids.stranger),
        },
        1: {},
      }),
    });
    await match.play("play");
    expect(match.state.players[0]!.hand).toHaveLength(4);
    expect(match.state.memory).toBe(3);
  });

  it("returns the Tamer that paid to the hand", async () => {
    const source = await readCard({
      effectText: "[On Play] By returning 1 of your Tamers to the hand, delete 1 of your opponent's Digimon.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, keeper: tamer, stranger },
      board: (ids) => ({
        0: { battleArea: [ids.keeper], hand: [{ card: ids.source, as: "play" }] },
        1: { battleArea: [ids.stranger] },
      }),
    });
    await match.play("play");
    expect(match.state.players[0]!.hand.map(({ cardId }) => cardId)).toEqual([match.cardIds.keeper]);
    expect(match.state.players[1]!.battleArea).toHaveLength(0);
  });

  it.each([
    { duration: "until the end of their turn", afterTurn: [9000, 1000] },
    { duration: "for the turn", afterTurn: [5000, 5000] },
  ])("ends both halves of a sentence together: $duration", async ({ duration, afterTurn }) => {
    const source = await readCard({
      effectText: `[On Play] This Digimon gets +4000 DP and 1 of your opponent's Digimon gets -4000 DP ${duration}.`,
    });
    const match = setupCustomScriptMatch({
      cards: { source: { ...source, dp: 5000 }, stranger },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }], deck: Array<string>(4).fill(ids.stranger) },
        1: { battleArea: [{ card: ids.stranger, as: "target" }], deck: Array<string>(4).fill(ids.stranger) },
      }),
    });
    await match.play("play");
    const [played] = match.state.players[0]!.battleArea;
    expect([played!.currentDP, match.perm("target").currentDP]).toEqual([9000, 1000]);
    await advance(match.engine).runTurn(0);
    expect([played!.currentDP, match.perm("target").currentDP]).toEqual(afterTurn);
  });

  it("weakens the opponent's Digimon that attacks, not another one", async () => {
    const source = await readCard({
      effectText:
        "[Opponent's Turn] When an opponent's Digimon attacks, by suspending this Tamer, that Digimon gets -3000 DP for the turn.",
    });
    const match = setupCustomScriptMatch({
      cards: { source: { ...tamer, ...source }, stranger: { ...stranger, dp: 9000 } },
      board: (ids) => ({
        0: { battleArea: [{ card: ids.source, as: "keeper" }], security: [ids.source, ids.source] },
        1: {
          battleArea: [
            { card: ids.stranger, as: "idle" },
            { card: ids.stranger, as: "attacker" },
          ],
        },
      }),
    });
    await match.ready();
    match.state.turnSeat = 1;
    await advance(match.engine).recompute();
    expect(
      match.engine.applyIntent(1, {
        type: "attack",
        attackerPermanentId: match.perm("attacker").permanentId,
        target: { kind: "player" },
      }),
    ).toEqual({ ok: true });
    await advance(match.engine).finishAttack();
    await match.resolve();
    expect(match.perm("keeper").isSuspended).toBe(true);
    expect([match.perm("attacker").currentDP, match.perm("idle").currentDP]).toEqual([6000, 9000]);
  });

  it.each([
    { keepers: 1, dp: 7000 },
    { keepers: 0, dp: 5000 },
  ])("keeps the bonus of a 'While' effect only with a Tamer ($keepers)", async ({ keepers, dp }) => {
    const source = await readCard({ effectText: "[All Turns] While you have a Tamer, this Digimon gets +2000 DP." });
    const match = setupCustomScriptMatch({
      cards: { source: { ...source, dp: 5000 }, keeper: tamer },
      board: (ids) => ({
        0: { battleArea: [{ card: ids.source, as: "source" }, ...Array<string>(keepers).fill(ids.keeper)] },
        1: {},
      }),
    });
    await match.ready();
    expect(match.perm("source").currentDP).toBe(dp);
  });

  it.each([
    { played: "harbor", reduction: 2 },
    { played: "stranger", reduction: 0 },
  ] as const)("suspends the Tamer to play $played for $reduction less", async ({ played, reduction }) => {
    const source = await readCard({
      effectText:
        "[Your Turn] When you would play a [Harbor] trait Digimon card, by suspending this Tamer, reduce the play cost by 2.",
    });
    const match = setupCustomScriptMatch({
      memory: 10,
      cards: {
        source: { ...tamer, ...source },
        harbor: { ...harbor, playCost: 5 },
        stranger: { ...stranger, playCost: 5 },
      },
      board: (ids) => ({
        0: { battleArea: [{ card: ids.source, as: "keeper" }], hand: [{ card: ids[played], as: "play" }] },
        1: {},
      }),
    });
    await match.play("play");
    expect(match.state.memory).toBe(10 - 5 + reduction);
    expect(match.perm("keeper").isSuspended).toBe(reduction > 0);
  });

  it("stops Digimon that the opponent plays later from attacking and blocking", async () => {
    const source = await readCard({
      effectText: "[On Play] None of your opponent's Digimon can attack or block until the end of their turn.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, stranger },
      board: (ids) => ({
        0: { battleArea: [{ card: ids.stranger, as: "own" }], hand: [{ card: ids.source, as: "play" }] },
        1: { battleArea: [{ card: ids.stranger, as: "present" }], hand: [{ card: ids.stranger, as: "later" }] },
      }),
    });
    await match.play("play");
    await advance(match.engine).verb.playInstances([match.inst("later").instanceId]);
    await match.resolve();
    const { battleArea } = match.state.players[1]!;
    expect(battleArea).toHaveLength(2);
    for (const restriction of ["attack", "block"] as const) {
      expect(battleArea.map((permanent) => observe(match.engine).isRestricted(permanent, restriction))).toEqual([
        true,
        true,
      ]);
      expect(observe(match.engine).isRestricted(match.perm("own"), restriction)).toBe(false);
    }
  });

  it.each([
    { allies: 1, survivors: ["source"] },
    { allies: 0, survivors: [] },
  ] as const)("survives a deletion only by deleting one of $allies others", async ({ allies, survivors }) => {
    const source = await readCard({
      effectText:
        "[All Turns] When this Digimon would be deleted, by deleting 1 of your other Digimon, it isn't deleted.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, stranger },
      board: (ids) => ({
        0: { battleArea: [{ card: ids.source, as: "source" }, ...Array<string>(allies).fill(ids.stranger)] },
        1: {},
      }),
    });
    await match.ready();
    await advance(match.engine).verb.deletePermanent([match.perm("source").permanentId], "byEffect");
    await match.resolve();
    expect(match.state.players[0]!.battleArea.map(({ topCard }) => topCard.cardId)).toEqual(
      survivors.map((card) => match.cardIds[card]),
    );
  });

  it.each([
    { preferOptionIndex: 0, drawn: 1, memory: 0 },
    { preferOptionIndex: 1, drawn: 0, memory: 2 },
  ])("runs only choice $preferOptionIndex of a list", async ({ preferOptionIndex, drawn, memory }) => {
    const source = await readCard({
      effectText: "[On Play] Activate 1 of the following effects:\n・Draw 1 card.\n・Gain 2 memory.",
    });
    const match = setupCustomScriptMatch({
      memory: 5,
      preferOptionIndex,
      cards: { source: { ...source, playCost: 3 }, stranger },
      board: (ids) => ({ 0: { hand: [{ card: ids.source, as: "play" }], deck: [ids.stranger, ids.stranger] }, 1: {} }),
    });
    await match.play("play");
    expect(match.state.players[0]!.hand).toHaveLength(drawn);
    expect(match.state.memory).toBe(5 - 3 + memory);
  });

  it.each([true, false])("activates Delay by trashing the Option, just placed %s", async (enteredThisTurn) => {
    const source = await readCard({ optionEffectText: "[Main] <Delay>\n・Gain 2 memory." });
    const match = setupCustomScriptMatch({
      cards: { source: { ...source, kind: CardKind.Option, level: undefined, dp: undefined } },
      board: (ids) => ({ 0: { battleArea: [{ card: ids.source, as: "placed", enteredThisTurn }] }, 1: {} }),
    });
    await match.ready();
    const placed = match.perm("placed");
    const effects = observe(match.engine).activatableEffects(placed);
    expect(effects).toHaveLength(enteredThisTurn ? 0 : 1);
    for (const { effectKey } of effects) {
      expect(
        match.engine.applyIntent(0, {
          type: "activateEffect",
          sourceInstanceId: placed.topCard.instanceId,
          effectKey,
        }),
      ).toEqual({ ok: true });
    }
    await match.resolve();
    expect(match.state.memory).toBe(enteredThisTurn ? 5 : 7);
    expect(match.state.players[0]!.trash).toHaveLength(enteredThisTurn ? 0 : 1);
  });
});
