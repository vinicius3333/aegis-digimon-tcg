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

const harbormon = { name: "Harbormon", level: 3, dp: 3000, colors: [CardColor.Red] };
const stranger = { name: "Strangermon", level: 4, dp: 5000, colors: [CardColor.Blue] };
const giant = { name: "Giantmon", level: 6, dp: 11000, colors: [CardColor.Green] };
const tamer = { name: "Harbor Master", kind: CardKind.Tamer, dp: undefined, level: undefined };
const listCards = (cards: Iterable<{ cardId: string }>) => [...cards].map(({ cardId }) => cardId);

describe("the last hidden zone wordings, in a real match", () => {
  it.each([
    { rivals: ["harbormon", "stranger"], left: ["harbormon"], security: 1 },
    { rivals: ["harbormon"], left: [], security: 2 },
    { rivals: ["harbormon", "raised"], left: ["harbormon"], security: 1 },
  ] as const)("weighs the DP of the deleted Digimon among $rivals", async ({ rivals, left, security }) => {
    const source = await readCard({
      effectText:
        "[On Play] Delete 1 of your opponent's Digimon with the highest DP. If a Digimon with 5000 DP or more is deleted by this effect, trash the top card of your opponent's security stack.",
    });
    const raised = {
      ...harbormon,
      ...(await readCard({ effectText: "[All Turns] This Digimon gets +2000 DP." })),
      name: "Raisedmon",
    };
    const match = setupCustomScriptMatch({
      cards: { source, harbormon, stranger, raised },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }] },
        1: { battleArea: rivals.map((rival) => ids[rival]), security: [ids.stranger, ids.stranger] },
      }),
    });
    await match.play("play");
    const opponent = match.state.players[1]!;
    expect(opponent.battleArea.map(({ topCard }) => topCard.cardId)).toEqual(left.map((key) => match.cardIds[key]));
    expect(opponent.security).toHaveLength(security);
  });

  it.each([
    { trash: ["harbormon", "harbormon", "stranger"], dp: 9000, own: 5000 },
    { trash: ["harbormon", "stranger", "giant"], dp: 8000, own: 5000 },
    { trash: ["harbormon", "stranger"], dp: 11000, own: 3000 },
  ] as const)("counts the colors of $trash when they return to the deck", async ({ trash, dp, own }) => {
    const effectText =
      "[On Play] By returning 3 cards from your opponent's trash to the bottom of the deck, for the turn, this Digimon gets +2000 DP and, to 1 of their Digimon, give -1000 DP for each of those returned cards' colors.";
    const source = { ...(await readCard({ effectText })), dp: 3000 };
    const match = setupCustomScriptMatch({
      cards: { source, harbormon, stranger, giant },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }] },
        1: { battleArea: [{ card: ids.giant, as: "giant" }], trash: trash.map((key) => ids[key]) },
      }),
    });
    await match.play("play");
    expect(match.perm("giant").currentDP).toBe(dp);
    expect(match.state.players[0]!.battleArea[0]!.currentDP).toBe(own);
    expect(match.state.players[1]!.deck).toHaveLength(trash.length === 3 ? 3 : 0);
  });

  it.each([
    { ending: "delete the Digimon that digivolved with this effect", zone: "trash" },
    { ending: "return the Digimon that digivolved with this effect to its owner's hand", zone: "hand" },
  ] as const)("waits for the end of the turn to $ending", async ({ ending, zone }) => {
    const source = await readCard({
      effectText: `[On Play] The next time one of your Digimon digivolves from level 3 to level 4 this turn, reduce the memory cost of the digivolution by 2. At the end of the turn, ${ending}.`,
    });
    const evolved = { ...stranger, evoCosts: [{ color: CardColor.Red, level: 3, memoryCost: 3 }] };
    const match = setupCustomScriptMatch({
      cards: { source: { ...source, level: 5, playCost: 0 }, harbormon, evolved },
      board: (ids) => ({
        0: {
          battleArea: [{ card: ids.harbormon, as: "base" }, ids.harbormon],
          hand: [
            { card: ids.source, as: "play" },
            { card: ids.evolved, as: "evolved" },
          ],
          deck: [ids.harbormon, ids.harbormon],
        },
        1: {},
      }),
    });
    await match.play("play");
    const { permanentId } = match.perm("base");
    const { instanceId } = match.inst("evolved");
    expect(match.engine.applyIntent(0, { type: "digivolve", permanentId, instanceId })).toEqual({ ok: true });
    await match.resolve();
    const player = match.state.players[0]!;
    expect([match.state.memory, player.battleArea.length]).toEqual([4, 3]);
    await advance(match.engine).fireSubTrigger("endOfTurn");
    await match.resolve();
    expect(listCards(player[zone])).toContain(match.cardIds.evolved);
    expect(player.battleArea.map(({ topCard }) => topCard.cardId).toSorted()).toEqual(
      [match.cardIds.harbormon, match.cardIds.source].toSorted(),
    );
  });

  it.each([
    { shown: "harbormon", hand: 0, security: ["stranger", "stranger", "harbormon"] },
    { shown: "giant", hand: 1, security: ["stranger", "stranger"] },
  ] as const)("places the revealed $shown only when it is red", async ({ shown, hand, security }) => {
    const source = await readCard({
      effectText:
        "[On Play] Reveal 1 card in your hand. If it's red, place it at the bottom of your security stack face down. If it's not, return it to the hand.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, harbormon, stranger, giant },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }, ids[shown]], security: [ids.stranger, ids.stranger] },
        1: {},
      }),
    });
    await match.play("play");
    const player = match.state.players[0]!;
    expect(player.hand).toHaveLength(hand);
    expect(listCards(player.security)).toEqual(security.map((key) => match.cardIds[key]));
    expect(player.security.at(-1)!.faceUp).toBe(false);
  });

  it("places a Digimon that would be deleted at the bottom of the security stack", async () => {
    const watcher = await readCard({
      effectText:
        "[All Turns] When any of your [Harbormon] would be deleted, by suspending this Tamer, place 1 of those Digimon as the bottom security card.",
    });
    const match = setupCustomScriptMatch({
      cards: { watcher: { ...tamer, ...watcher }, harbormon, stranger },
      board: (ids) => ({
        0: {
          battleArea: [
            { card: ids.watcher, as: "watcher" },
            { card: ids.harbormon, as: "ally" },
            { card: ids.stranger, as: "other" },
          ],
          security: [ids.stranger],
        },
        1: {},
      }),
    });
    await match.ready();
    const { deletePermanent } = advance(match.engine).verb;
    await deletePermanent([match.perm("other").permanentId], "byEffect");
    await match.resolve();
    expect(match.perm("watcher").isSuspended).toBe(false);
    await deletePermanent([match.perm("ally").permanentId], "byEffect");
    await match.resolve();
    const player = match.state.players[0]!;
    expect(match.perm("watcher").isSuspended).toBe(true);
    expect(listCards(player.security)).toEqual([match.cardIds.stranger, match.cardIds.harbormon]);
    expect(listCards(player.trash)).toEqual([match.cardIds.stranger]);
  });

  it.each([
    { paid: "stranger", left: ["giant"] },
    { paid: "harbormon", left: ["giant", "stranger"] },
  ] as const)("compares levels with the returned $paid", async ({ paid, left }) => {
    const source = await readCard({
      effectText:
        "[On Play] By returning 1 of your Digimon to the bottom of the deck, delete 1 of your opponent's Digimon with level equal to or lower to your Digimon.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, harbormon, stranger, giant },
      board: (ids) => ({
        0: { battleArea: [ids[paid]], hand: [{ card: ids.source, as: "play" }] },
        1: { battleArea: [ids.giant, ids.stranger] },
      }),
    });
    await match.play("play");
    const [player, opponent] = match.state.players;
    expect(listCards(player!.deck)).toEqual([match.cardIds[paid]]);
    expect(opponent!.battleArea.map(({ topCard }) => topCard.cardId)).toEqual(left.map((key) => match.cardIds[key]));
  });

  it("deletes a Digimon with the level of the Digimon played from digivolution cards", async () => {
    const source = await readCard({
      effectText: "[On Play] Play 1 [Harbormon] from your Digimon's digivolution cards without paying the cost.",
    });
    const watcher = await readCard({
      effectText:
        "[All Turns] When you play a Digimon from digivolution cards, you may delete 1 of your opponent's Digimon of the same level.",
    });
    const match = setupCustomScriptMatch({
      cards: { source: { ...source, level: 4 }, watcher: { ...tamer, ...watcher }, harbormon, stranger, giant },
      board: (ids) => ({
        0: {
          battleArea: [ids.watcher, { card: ids.giant, as: "host", under: [ids.harbormon] }],
          hand: [{ card: ids.source, as: "play" }],
        },
        1: { battleArea: [ids.giant, ids.stranger, ids.harbormon] },
      }),
    });
    await match.play("play");
    expect(match.perm("host").stack).toHaveLength(0);
    expect(match.state.players[1]!.battleArea.map(({ topCard }) => topCard.cardId)).toEqual([
      match.cardIds.giant,
      match.cardIds.stranger,
    ]);
  });

  it("places the Digimon under the Tamer that its effect played", async () => {
    const source = await readCard({
      effectText:
        "[On Play] You may play 1 red Tamer card with inherited effects from your hand without paying the cost. If you did, place this Digimon under the played Tamer.",
    });
    const inherited = await readCard({ inheritedEffectText: "[Your Turn] This Digimon gets +1000 DP." });
    const match = setupCustomScriptMatch({
      cards: { source, teacher: { ...tamer, ...inherited, colors: [CardColor.Red] }, tamer },
      board: (ids) => ({
        0: { battleArea: [ids.tamer], hand: [{ card: ids.source, as: "play" }, ids.teacher] },
        1: {},
      }),
    });
    await match.play("play");
    const { battleArea } = match.state.players[0]!;
    expect(battleArea.map(({ topCard, stack }) => [topCard.cardId, listCards(stack)])).toEqual([
      [match.cardIds.tamer, []],
      [match.cardIds.teacher, [match.cardIds.source]],
    ]);
  });

  it.each([
    { revealed: "harbormon", isProtected: true },
    { revealed: "tamer", isProtected: false },
  ] as const)("declares Digimon and reveals $revealed", async ({ revealed, isProtected }) => {
    const source = await readCard({
      effectText:
        "[On Play] Declare 1 card category. Then, reveal the top card of your opponent's deck. If that card is of the declared category, 1 of your Digimon isn't affected by the effects of that card category for the turn. Return the revealed card to the top or the bottom of your opponent's deck.",
    });
    const match = setupCustomScriptMatch({
      preferOptionIndex: 0,
      cards: { source, harbormon, tamer },
      board: (ids) => ({
        0: { battleArea: [{ card: ids.harbormon, as: "ally" }], hand: [{ card: ids.source, as: "play" }] },
        1: { deck: [ids[revealed]] },
      }),
    });
    await match.play("play");
    const { isRestrictedByEffect } = observe(match.engine);
    expect(isRestrictedByEffect(match.perm("ally"), "beAffected", "Digimon")).toBe(isProtected);
    expect(isRestrictedByEffect(match.perm("ally"), "beAffected", "Tamer")).toBe(false);
    expect(match.state.players[1]!.deck).toHaveLength(1);
  });

  it.each(["digivolves", "is deleted"])("deletes the named Digimon when the guarded Digimon %s", async (event) => {
    const guarded = await readCard({
      effectText:
        "[All Turns] When this Digimon would digivolve or leave the battle area, delete all of your [Harbormon] and [Strangermon]. If this effect deletes, <Draw 1>.",
    });
    const evolved = { ...giant, evoCosts: [{ color: CardColor.Red, level: 5, memoryCost: 0 }] };
    const match = setupCustomScriptMatch({
      cards: { guarded: { ...guarded, level: 5, colors: [CardColor.Red] }, harbormon, stranger, evolved, tamer },
      board: (ids) => ({
        0: {
          battleArea: [{ card: ids.guarded, as: "guarded" }, ids.harbormon, ids.stranger, ids.tamer],
          hand: [{ card: ids.evolved, as: "evolved" }],
          deck: [ids.tamer, ids.tamer, ids.tamer],
        },
        1: { battleArea: [ids.harbormon] },
      }),
    });
    await match.ready();
    const { permanentId } = match.perm("guarded");
    const isDigivolving = event === "digivolves";
    const { instanceId } = match.inst("evolved");
    if (isDigivolving) {
      match.engine.applyIntent(0, { type: "digivolve", permanentId, instanceId });
    } else {
      await advance(match.engine).verb.deletePermanent([permanentId], "byEffect");
    }
    await match.resolve();
    const [player, opponent] = match.state.players;
    const { evolved: top, tamer: kept } = match.cardIds;
    expect(player!.battleArea.map(({ topCard }) => topCard.cardId)).toEqual(isDigivolving ? [top, kept] : [kept]);
    expect(player!.deck).toHaveLength(isDigivolving ? 1 : 2);
    expect(opponent!.battleArea).toHaveLength(1);
  });

  it.each([
    {
      effectText: "You may delete 1 of your Tamers and all of your opponent's Digimon with the highest DP.",
      left: { own: ["source"], rivals: ["harbormon", "stranger"] },
    },
    {
      effectText:
        "Choose 1 opponent's Digimon and delete the chosen Digimon and all of your opponent's Digimon with the same level.",
      left: { own: ["tamer", "source"], rivals: ["harbormon", "stranger"] },
    },
  ] as const)("$effectText", async ({ effectText, left }) => {
    const source = await readCard({ effectText: `[On Play] ${effectText}` });
    const match = setupCustomScriptMatch({
      cards: { source, harbormon, stranger, giant, tamer },
      board: (ids) => ({
        0: { battleArea: [ids.tamer], hand: [{ card: ids.source, as: "play" }] },
        1: { battleArea: [ids.giant, ids.harbormon, ids.giant, ids.stranger] },
      }),
    });
    await match.play("play");
    const [own, rivals] = match.state.players.map(({ battleArea }) => battleArea.map(({ topCard }) => topCard.cardId));
    expect({ own, rivals }).toEqual({
      own: left.own.map((key) => match.cardIds[key]),
      rivals: left.rivals.map((key) => match.cardIds[key]),
    });
  });
});
