import { CardColor, CardKind } from "@aegis/shared/schema/enums";
import { beforeAll, describe, expect, it } from "vitest";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";
import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";
import { suggestScript } from "#api/customCards/suggestion/suggestScript";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
import { advance } from "#api/engine/testkit/advance";
import { setupCustomScriptMatch } from "#api/engine/testkit/setupCustomScriptMatch";
import "#api/cards/index";

let index: SuggestionIndex;

beforeAll(async () => {
  index = await getSuggestionIndex();
}, 120_000);

async function readCard(effectText: string) {
  const { isComplete, script } = await suggestScript({ index, request: { effectText } });
  expect(isComplete).toBe(true);
  return { effectText, playCost: 3, ...(JSON.parse(script ?? "{}") as ScriptPiece) };
}

const tamer = { kind: CardKind.Tamer, dp: undefined, level: undefined };
const pebble = { name: "Quiet Pebble", level: 3, dp: 3000, playCost: 3 };
const boulder = { name: "Loud Boulder", level: 4, dp: 5000, playCost: 5 };
const option = { name: "Calm Order", kind: CardKind.Option, dp: undefined, level: undefined, colors: [CardColor.Red] };

describe("removal sentences that no official card prints, in a real match", () => {
  it.each([
    "By trashing 1 Digimon card in your hand, delete 1 of your opponent's Digimon with the same level as that card.",
    "By trashing 1 Digimon card in your hand, delete 1 of your opponent's Digimon with the same name as that card.",
  ])("compares with the card that paid: %s", async (sentence) => {
    const source = await readCard(`[On Play] ${sentence}`);
    const match = setupCustomScriptMatch({
      cards: { source, pebble, boulder },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }, ids.boulder] },
        1: { battleArea: [ids.pebble, ids.boulder] },
      }),
    });
    await match.play("play");
    expect(match.state.players[1]!.battleArea.map(({ topCard }) => topCard.cardId)).toEqual([match.cardIds.pebble]);
  });

  it("compares with this Digimon's play cost", async () => {
    const source = await readCard(
      "[On Play] Delete 1 of your opponent's Digimon with the same play cost as this Digimon.",
    );
    const match = setupCustomScriptMatch({
      cards: { source, pebble, boulder },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }] },
        1: { battleArea: [ids.boulder, ids.pebble] },
      }),
    });
    await match.play("play");
    expect(match.state.players[1]!.battleArea.map(({ topCard }) => topCard.cardId)).toEqual([match.cardIds.boulder]);
  });

  it("returns every Digimon that shares the chosen name", async () => {
    const source = await readCard(
      "[On Play] Choose 1 of your opponent's Digimon. Return all of your opponent's Digimon with the same name as the chosen Digimon to the hand.",
    );
    const match = setupCustomScriptMatch({
      cards: { source, pebble, boulder },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }] },
        1: { battleArea: [ids.pebble, ids.boulder, ids.pebble] },
      }),
    });
    await match.play("play");
    const { battleArea, hand } = match.state.players[1]!;
    expect([battleArea.length, hand.length]).toEqual([1, 2]);
  });

  it.each([
    { suspended: false, preferOptionIndex: 0 },
    { suspended: true, preferOptionIndex: 1 },
  ])("turns a Digimon that is suspended: $suspended", async ({ suspended, preferOptionIndex }) => {
    const source = await readCard("[On Play] You may change the orientation of 1 of your opponent's Digimon.");
    const match = setupCustomScriptMatch({
      preferOptionIndex,
      cards: { source, pebble },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }] },
        1: { battleArea: [{ card: ids.pebble, as: "rival", suspended }] },
      }),
    });
    await match.play("play");
    expect(match.perm("rival").isSuspended).toBe(!suspended);
  });

  it("returns the Digimon that the opponent chose", async () => {
    const source = await readCard(
      "[On Play] Your opponent chooses 1 of their Digimon. Return it to the hand. Then, delete 1 of your opponent's Tamers.",
    );
    const match = setupCustomScriptMatch({
      cards: { source, pebble, keeper: tamer },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }] },
        1: { battleArea: [ids.pebble, ids.pebble, ids.keeper] },
      }),
    });
    await match.play("play");
    const [, rival] = match.state.players;
    expect(rival!.hand).toHaveLength(1);
    expect(rival!.battleArea.map(({ topCard }) => topCard.cardId)).toEqual([match.cardIds.pebble]);
  });

  it("keeps only the Digimon that the opponent chose", async () => {
    const source = await readCard(
      "[On Play] Your opponent chooses 1 of their Digimon. Delete all of their other Digimon.",
    );
    const match = setupCustomScriptMatch({
      cards: { source, pebble },
      board: (ids) => ({
        0: { battleArea: [ids.pebble], hand: [{ card: ids.source, as: "play" }] },
        1: { battleArea: [ids.pebble, ids.pebble, ids.pebble] },
      }),
    });
    await match.play("play");
    expect(match.state.players.map(({ battleArea }) => battleArea.length)).toEqual([2, 1]);
  });

  it("deletes only the other Digimon with the level of the one that the opponent chose", async () => {
    const source = await readCard(
      "[On Play] Your opponent chooses 1 of their Digimon. Delete all of their other Digimon with the same level as it.",
    );
    const match = setupCustomScriptMatch({
      cards: { source, pebble, boulder },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }] },
        1: { battleArea: [ids.pebble, ids.pebble, ids.boulder] },
      }),
    });
    await match.play("play");
    expect(match.state.players[1]!.battleArea.map(({ topCard }) => topCard.cardId)).toEqual([
      match.cardIds.pebble,
      match.cardIds.boulder,
    ]);
  });

  it("trashes only the card described, from the opponent's digivolution cards", async () => {
    const source = await readCard(
      "[On Play] Trash any 1 Option card from 1 of your opponent's Digimon's digivolution cards.",
    );
    const match = setupCustomScriptMatch({
      cards: { source, pebble, option },
      board: (ids) => ({
        0: { battleArea: [{ card: ids.pebble, under: [ids.option] }], hand: [{ card: ids.source, as: "play" }] },
        1: { battleArea: [{ card: ids.pebble, as: "rival", under: [ids.pebble, ids.option, ids.pebble] }] },
      }),
    });
    await match.play("play");
    const [own, rival] = match.state.players;
    expect(own!.trash).toHaveLength(0);
    expect(rival!.trash.map(({ cardId }) => cardId)).toEqual([match.cardIds.option]);
    expect(match.perm("rival").stack).toHaveLength(2);
  });

  it("unsuspends the Digimon that got the card, not another one", async () => {
    const source = await readCard(
      "[On Play] Place 1 [Quiet Pebble] from your trash under 1 of your level 4 Digimon. Then, unsuspend that Digimon.",
    );
    const match = setupCustomScriptMatch({
      cards: { source: { ...source, level: 5 }, pebble, boulder },
      board: (ids) => ({
        0: {
          battleArea: [
            { card: ids.pebble, as: "other", suspended: true },
            { card: ids.boulder, as: "host", suspended: true },
          ],
          hand: [{ card: ids.source, as: "play" }],
          trash: [ids.pebble],
        },
        1: {},
      }),
    });
    await match.play("play");
    expect(match.perm("host").stack).toHaveLength(1);
    expect([match.perm("host").isSuspended, match.perm("other").isSuspended]).toEqual([false, true]);
  });

  it.each([
    { hand: 1, hosts: 1, left: 0 },
    { hand: 0, hosts: 0, left: 1 },
  ])("places this Tamer only under the Digimon it played: $hand in hand", async ({ hand, hosts, left }) => {
    const source = await readCard(
      "[On Play] You may play 1 [Quiet Pebble] from your hand without paying the cost. Then, place this Tamer as its bottom digivolution card.",
    );
    const match = setupCustomScriptMatch({
      cards: { source: { ...source, ...tamer }, pebble, boulder },
      board: (ids) => ({
        0: {
          battleArea: [ids.boulder],
          hand: [{ card: ids.source, as: "play" }, ...Array<string>(hand).fill(ids.pebble)],
        },
        1: {},
      }),
    });
    await match.play("play");
    const { battleArea } = match.state.players[0]!;
    const played = battleArea.filter(({ topCard }) => topCard.cardId === match.cardIds.pebble);
    expect(played.map(({ stack }) => stack.length)).toEqual(Array<number>(hosts).fill(1));
    expect(battleArea.filter(({ topCard }) => topCard.cardId === match.cardIds.source)).toHaveLength(left);
  });

  it.each(["had [Quiet Pebble]", "has a red card"])("asks a deleted Digimon what was under it: %s", async (look) => {
    const source = await readCard("[On Play] Delete all of your Digimon.");
    const carrier = await readCard(`[On Deletion] If this Digimon ${look} in its digivolution cards, <Draw 1>.`);
    const match = setupCustomScriptMatch({
      cards: {
        source,
        carrier: { ...carrier, level: 4, colors: [CardColor.Blue] },
        pebble: { ...pebble, colors: [CardColor.Red] },
        boulder: { ...boulder, colors: [CardColor.Blue] },
      },
      board: (ids) => ({
        0: {
          battleArea: [
            { card: ids.carrier, under: [ids.pebble] },
            { card: ids.carrier, under: [ids.boulder] },
          ],
          hand: [{ card: ids.source, as: "play" }],
          deck: Array<string>(4).fill(ids.boulder),
        },
        1: {},
      }),
    });
    await match.play("play");
    expect(match.state.players[0]!.hand).toHaveLength(1);
  });

  it("lowers the DP of the Digimon attacked, not of another one", async () => {
    const attacker = await readCard(
      "[Your Turn] When this Digimon attacks an opponent's Digimon, that Digimon gets -3000 DP for the turn.",
    );
    const match = setupCustomScriptMatch({
      cards: { attacker: { ...attacker, dp: 3000 }, boulder },
      board: (ids) => ({
        0: { battleArea: [{ card: ids.attacker, as: "attacker" }] },
        1: {
          battleArea: [
            { card: ids.boulder, as: "other", suspended: true },
            { card: ids.boulder, as: "attacked", suspended: true },
          ],
        },
      }),
    });
    await match.ready();
    const [attackerPermanentId, permanentId] = ["attacker", "attacked"].map((name) => match.perm(name).permanentId);
    expect(
      match.engine.applyIntent(0, {
        type: "attack",
        attackerPermanentId: attackerPermanentId!,
        target: { kind: "permanent", permanentId: permanentId! },
      }),
    ).toEqual({ ok: true });
    await match.resolve();
    await advance(match.engine).finishAttack();
    const [own, rival] = match.state.players;
    expect(own!.battleArea).toHaveLength(1);
    expect(rival!.battleArea.map((permanent) => permanent.permanentId)).toEqual([match.perm("other").permanentId]);
  });
});
