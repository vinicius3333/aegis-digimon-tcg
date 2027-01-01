import type { SuggestCustomScriptRequest } from "@aegis/shared/customCards/CustomScriptSuggestionContracts";
import { beforeAll, describe, expect, it } from "vitest";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";
import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";
import { suggestScript } from "#api/customCards/suggestion/suggestScript";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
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

const harbormon = { name: "Harbormon", level: 3, dp: 3000 };
const stranger = { name: "Strangermon", level: 4, dp: 5000 };
const traveler = { name: "Travelermon", level: 4, dp: 4000 };

describe("hidden zone wordings of players, in a real match", () => {
  it.each([
    { declared: "Digimon", preferOptionIndex: 0, hand: 1, trash: 0 },
    { declared: "Tamer", preferOptionIndex: 1, hand: 0, trash: 1 },
    { declared: "Option", preferOptionIndex: 2, hand: 0, trash: 1 },
  ])("compares the revealed Digimon card with the declared $declared", async ({ preferOptionIndex, hand, trash }) => {
    const source = await readCard({
      effectText:
        "[On Play] Declare 1 card category. Reveal the top card of your deck. If it's the declared category, add it to your hand. Otherwise, trash it.",
    });
    const match = setupCustomScriptMatch({
      preferOptionIndex,
      cards: { source, stranger },
      board: (ids) => ({ 0: { hand: [{ card: ids.source, as: "play" }], deck: [ids.stranger, ids.stranger] }, 1: {} }),
    });
    await match.play("play");
    const [player] = match.state.players;
    expect([player!.hand.length, player!.trash.length, player!.deck.length]).toEqual([hand, trash, 1]);
  });

  it.each([
    { waiting: 1, preferOptionIndex: 1, drawn: 1 },
    { waiting: 1, preferOptionIndex: 0, drawn: 0 },
    { waiting: 0, preferOptionIndex: 1, drawn: 0 },
  ])(
    "draws $drawn with $waiting [Harbormon] in play when the player picks effect $preferOptionIndex",
    async ({ waiting, preferOptionIndex, drawn }) => {
      const source = await readCard({
        effectText: "[On Play] Trash the top card of your deck. If you have a [Harbormon], you may draw 1 instead.",
      });
      const match = setupCustomScriptMatch({
        preferOptionIndex,
        cards: { source, harbormon, stranger },
        board: (ids) => ({
          0: {
            battleArea: Array<string>(waiting).fill(ids.harbormon),
            hand: [{ card: ids.source, as: "play" }],
            deck: [ids.stranger, ids.stranger],
          },
          1: {},
        }),
      });
      await match.play("play");
      const [player] = match.state.players;
      expect([player!.hand.length, player!.trash.length]).toEqual([drawn, 1 - drawn]);
    },
  );

  it.each([
    { place: "the battle area", battleArea: 1, hand: 0 },
    { place: "the hand", battleArea: 0, hand: 1 },
  ])("places a card from $place under the Digimon that was played", async ({ battleArea, hand }) => {
    const source = await readCard({
      effectText:
        "[On Play] Place 1 of your [Harbormon] from in play or from your hand under this Digimon as its bottom digivolution card.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, harbormon },
      board: (ids) => ({
        0: {
          battleArea: Array<string>(battleArea).fill(ids.harbormon),
          hand: [{ card: ids.source, as: "play" }, ...Array<string>(hand).fill(ids.harbormon)],
        },
        1: {},
      }),
    });
    await match.play("play");
    const [player] = match.state.players;
    expect(player!.hand).toHaveLength(0);
    expect(player!.battleArea.map(({ topCard }) => topCard.cardId)).toEqual([match.cardIds.source]);
    expect(player!.battleArea[0]!.stack.map(({ cardId }) => cardId)).toEqual([match.cardIds.harbormon]);
  });

  it("places the top card of the deck at the bottom of the security stack", async () => {
    const source = await readCard({
      effectText: "[On Play] Place the top card of your deck at the bottom of your security stack.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, harbormon, stranger },
      board: (ids) => ({
        0: {
          hand: [{ card: ids.source, as: "play" }],
          deck: [ids.harbormon, ids.stranger],
          security: [ids.stranger, ids.stranger],
        },
        1: {},
      }),
    });
    await match.play("play");
    const [player] = match.state.players;
    const { harbormon: placed, stranger: other } = match.cardIds;
    expect(player!.security.map(({ cardId }) => cardId)).toEqual([other, other, placed]);
    expect(player!.security.at(-1)!.faceUp).toBe(false);
    expect(player!.deck).toHaveLength(1);
  });

  it("returns the trash of both players to their own decks", async () => {
    const source = await readCard({
      effectText: "[On Play] Return all cards from both players' trashes to the bottom of their decks.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, harbormon, stranger },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }], deck: [ids.stranger], trash: [ids.harbormon, ids.harbormon] },
        1: { deck: [ids.stranger], trash: [ids.stranger] },
      }),
    });
    await match.play("play");
    expect(match.state.players.map(({ trash, deck }) => [trash.length, deck.length])).toEqual([
      [0, 3],
      [0, 2],
    ]);
    expect(match.state.players[0]!.deck[0]!.cardId).toBe(match.cardIds.stranger);
  });

  const { H, S, T } = { H: "harbormon", S: "stranger", T: "traveler" } as const;
  it.each([
    {
      effectText: "Return 2 [Harbormon] from your hand to the bottom of your deck in any order.",
      moved: { hand: [S], deck: [S, H, H] },
    },
    {
      effectText: "Place 1 [Strangermon] from your hand on top of your security stack.",
      moved: { hand: [H, H], security: [S, T, T] },
    },
    {
      effectText: "Place 1 [Harbormon] from your hand face up as your bottom security card.",
      moved: { hand: [H, S], security: [T, T, H] },
    },
    {
      effectText: "Place 1 [Travelermon] from your trash at the bottom of your deck.",
      moved: { trash: [S], deck: [S, T] },
    },
    {
      effectText: "Return 2 cards from your trash to the top of your deck in any order.",
      moved: { trash: [], deck: [S, T, S] },
    },
    { effectText: "Look at your security stack.", moved: {} },
    { effectText: "Trash cards in your hand until you have 1 left.", moved: { hand: [S], trash: [S, T, H, H] } },
  ])("$effectText", async ({ effectText, moved }) => {
    const source = await readCard({ effectText: `[On Play] ${effectText}` });
    const match = setupCustomScriptMatch({
      cards: { source, harbormon, stranger, traveler },
      board: ({ source: played, harbormon: own, stranger: other, traveler: far }) => ({
        0: {
          hand: [{ card: played, as: "play" }, own, own, other],
          deck: [other],
          trash: [other, far],
          security: [far, far],
        },
        1: {},
      }),
    });
    await match.play("play");
    const [player] = match.state.players;
    const keys = Object.fromEntries(Object.entries(match.cardIds).map(([key, cardId]) => [cardId, key]));
    const list = (cards: Iterable<{ cardId: string }>) => [...cards].map(({ cardId }) => keys[cardId]);
    expect({
      hand: list(player!.hand),
      deck: list(player!.deck),
      trash: list(player!.trash),
      security: list(player!.security),
    }).toEqual({ hand: [H, H, S], deck: [S], trash: [S, T], security: [T, T], ...moved });
  });

  it("returns the top card of the deck to the bottom when the player picks the bottom", async () => {
    const source = await readCard({
      effectText: "[On Play] Look at the top card of your deck. You may place it at the bottom of your deck.",
    });
    const match = setupCustomScriptMatch({
      preferOptionIndex: 1,
      cards: { source, harbormon, stranger },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }], deck: [ids.harbormon, ids.stranger] },
        1: {},
      }),
    });
    await match.play("play");
    const { harbormon: looked, stranger: other } = match.cardIds;
    expect(match.state.players[0]!.deck.map(({ cardId }) => cardId)).toEqual([other, looked]);
  });

  it.each([
    {
      effectText:
        "Your opponent trashes cards in their hand until they have 2 left. For every 2 cards trashed by this effect, delete 1 of your opponent's Digimon.",
      left: { hand: 2, digimon: 4 },
    },
    {
      effectText:
        "Trash all of your security cards. For each card this effect trashed, delete 1 of your opponent's Digimon.",
      left: { ownSecurity: 0, digimon: 3 },
    },
    {
      effectText:
        "Reveal the top 3 cards of your deck. Add all [Harbormon] among them to your hand. Place the remaining cards at the bottom of your deck in any order. Then, suspend 1 of your opponent's Digimon for each card added to your hand by this effect.",
      left: { suspended: 2 },
    },
    {
      effectText:
        "For every 2 unsuspended Digimon and/or Tamers your opponent has in play, trash 1 card from the top of your opponent's security stack.",
      left: { security: 1 },
    },
    { effectText: "Place 1 level 3 Digimon as the bottom security card.", left: { digimon: 4, security: 4 } },
  ])("$effectText", async ({ effectText, left }) => {
    const source = { ...(await readCard({ effectText: `[On Play] ${effectText}` })), level: 5 };
    const match = setupCustomScriptMatch({
      cards: { source, harbormon, stranger },
      board: (ids) => ({
        0: {
          hand: [{ card: ids.source, as: "play" }],
          deck: [ids.harbormon, ids.stranger, ids.harbormon, ids.stranger],
          security: [ids.stranger, ids.stranger],
        },
        1: {
          battleArea: Array<string>(5).fill(ids.harbormon),
          hand: Array<string>(5).fill(ids.stranger),
          security: Array<string>(3).fill(ids.stranger),
        },
      }),
    });
    await match.play("play");
    const [player, opponent] = match.state.players;
    expect({
      ownSecurity: player!.security.length,
      hand: opponent!.hand.length,
      digimon: opponent!.battleArea.length,
      suspended: opponent!.battleArea.filter(({ isSuspended }) => isSuspended).length,
      security: opponent!.security.length,
    }).toEqual({ ownSecurity: 2, hand: 5, digimon: 5, suspended: 0, security: 3, ...left });
  });

  it("places a card from a digivolution stack face up at the bottom of the security stack", async () => {
    const source = await readCard({
      effectText:
        "[On Play] Place 1 [Harbormon] from your Digimon's digivolution cards face up as your bottom security card.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, harbormon, stranger },
      board: (ids) => ({
        0: {
          battleArea: [{ card: ids.stranger, as: "host", under: [ids.harbormon] }],
          hand: [{ card: ids.source, as: "play" }],
          security: [ids.stranger],
        },
        1: {},
      }),
    });
    await match.play("play");
    const [player] = match.state.players;
    expect(match.perm("host").stack).toHaveLength(0);
    expect(player!.security.map(({ cardId, faceUp }) => [cardId, faceUp])).toEqual([
      [match.cardIds.stranger, false],
      [match.cardIds.harbormon, true],
    ]);
  });

  it("gives Iceclad to a Digimon that compares digivolution cards instead of DP", async () => {
    const source = await readCard({
      effectText:
        "[All Turns] Other than against Security Digimon, compare the number of digivolution cards instead of DP in this Digimon's battles.",
    });
    const match = setupCustomScriptMatch({
      cards: { source },
      board: (ids) => ({ 0: { battleArea: [{ card: ids.source, as: "frozen" }] }, 1: {} }),
    });
    await match.ready();
    expect(observe(match.engine).hasKeyword(match.perm("frozen"), "IceClad")).toBe(true);
  });
});
