import { beforeAll, describe, expect, it, vi } from "vitest";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";
import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
import { suggestScript } from "#api/customCards/suggestion/suggestScript";

vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

let index: SuggestionIndex;

beforeAll(async () => {
  index = await getSuggestionIndex();
});

async function readActions(effectText: string): Promise<unknown> {
  const { isComplete, script } = await suggestScript({ index, request: { effectText } });
  return isComplete && script !== null ? (JSON.parse(script) as ScriptPiece).effects?.[0]?.actions : undefined;
}

const security = "SecurityManipulation";
const harbor = { nameOrTrait: [{ match: "trait", tokens: ["Harbor"] }] };
const harbormon = { nameOrTrait: [{ match: "nameExact", tokens: ["Harbormon"] }] };
const draw = { kind: "Draw", controller: "mine", amount: 1 };
const gain = { kind: "GainMemory", amount: 1 };
const shuffle = { kind: security, op: "shuffle", controller: "mine" };
const trashSecurity = { kind: security, op: "trashTop", controller: "opponent", amount: 1 };
const trashHand = (rest: object) => ({
  kind: "Trash",
  target: { filter: { controller: "opponent", zone: "hand" } },
  ...rest,
});
const findHarbormon = {
  kind: "Search",
  searchZone: "security",
  filter: { ...harbormon, zone: "security" },
  count: 1,
  to: "hand",
};
const revealOne = (kind: string) => [
  { kind: "RevealAdd", revealCount: 1, add: [{ filter: { kind: [kind] }, count: 1, to: "hand" }], rest: "deckTop" },
];

describe("reading player wordings about hidden zones", () => {
  it.each<[string, object[]]>([
    ["Choose 1 card in your opponent's hand without looking and trash it.", [trashHand({ blind: true })]],
    ["Your opponent discards 2 cards at random.", [trashHand({ blind: true, target: { count: 2 } })]],
    ["Trash 1 random card from your opponent's hand.", [trashHand({ blind: true })]],
    [
      "Your opponent trashes cards in their hand until they have 5 left.",
      [trashHand({ chooser: "opponent", target: { untilHandSize: 5 } })],
    ],
    ["Your opponent trashes their hand.", [trashHand({ target: { count: "all" } })]],
    [
      "Each player trashes 1 card in their hand.",
      [{ kind: "Trash", target: { filter: { controller: "mine" } } }, trashHand({ chooser: "opponent" })],
    ],
    ["Mill 3 cards.", [{ kind: "TrashTopDeck", controller: "mine", amount: 3 }]],
    ["Your opponent mills 2 cards.", [{ kind: "TrashTopDeck", controller: "opponent", amount: 2 }]],
    ["Look at your security stack.", [{ kind: "Search", searchZone: "security", count: "all", to: "revealed" }]],
    ["Shuffle your security stack.", [shuffle]],
    ["Turn your opponent's top security card face up.", [{ kind: security, op: "flipFaceUp", controller: "opponent" }]],
    ["Trash 1 card from the top of your opponent's security stack.", [trashSecurity]],
    ["Trash all of your security cards.", [{ kind: security, op: "trashTop", controller: "mine", leaveCount: 0 }]],
    [
      "Trash cards from the top of both players' security stacks until they have 3 left.",
      [{ kind: security, op: "trashTop", bothPlayers: true, leaveCount: 3 }],
    ],
    [
      "Your opponent may trash their top security card. If they don't, <Draw 1>.",
      [
        { ...trashSecurity, optionalFor: "opponent" },
        { ...draw, condition: { kind: "ifThisEffectDidNotAct" } },
      ],
    ],
    [
      "Place the top card of your deck at the bottom of your security stack.",
      [{ kind: security, op: "placeFromDeck", source: "deck", amount: 1, toTop: false }],
    ],
    [
      "Place 1 [Harbormon] from this Digimon's digivolution cards on top of your security stack.",
      [
        {
          kind: security,
          op: "addTop",
          source: { filter: { ...harbormon, zone: "digivolutionCards", hostFilter: { isSelfRef: true } }, count: 1 },
        },
      ],
    ],
    [
      "Place 1 [Harbormon] from your hand or your Digimon's digivolution cards face up as your bottom security card.",
      [
        {
          kind: security,
          op: "addBottom",
          source: { filter: { ...harbormon, zone: ["hand", "digivolutionCards"], hostFilter: { kind: ["Digimon"] } } },
          faceUp: true,
        },
      ],
    ],
    [
      "Reveal all of your opponent's security cards, and trash 1 of them. Then, your opponent shuffles their security stack.",
      [
        { ...trashSecurity, source: "reveal" },
        { kind: security, op: "addBottom", controller: "opponent", source: "rest" },
        { ...shuffle, controller: "opponent" },
      ],
    ],
    [
      "Reveal the top card of your opponent's security stack. If it's a Tamer card, gain 1 memory.",
      [
        { kind: security, op: "revealTop", controller: "opponent" },
        { ...gain, condition: { kind: "triggerRevealedMatchesFilter", filter: { kind: ["Tamer"] } } },
        { kind: security, op: "addTop", controller: "opponent", source: "revealed", faceDown: true },
      ],
    ],
    [
      "Look at the top card of your security stack. You may add it to your hand. If you do, <Recovery +1 (Deck)>.",
      [{ kind: security, op: "lookAndMayAddToHand", ifAddedToHand: [{ kind: "Recover", amount: 1 }] }],
    ],
    [
      "Return your opponent's top security card to the bottom of their deck.",
      [{ kind: "Return", target: { filter: { zone: "security", position: "top" } }, to: "deckBottom" }],
    ],
    [
      "Return 2 cards from your hand to the bottom of your deck in any order.",
      [{ kind: "Return", target: { filter: { zone: "hand" }, count: 2 }, to: "deckBottom", order: "any" }],
    ],
    [
      "Place 1 [Harbor] trait card from your trash at the bottom of your deck.",
      [{ kind: "Return", target: { filter: { ...harbor, zone: "trash", controller: "mine" } }, to: "deckBottom" }],
    ],
    [
      "Return all cards from both players' trashes to the bottom of their decks.",
      [{ kind: "Return", target: { filter: { controller: "any", zone: "trash" }, count: "all" }, to: "deckBottom" }],
    ],
    [
      "Add this card or 1 [Harbormon] from your trash to your hand.",
      [{ kind: "Modal", choose: 1, options: [[{ kind: "AddToHandSelf" }], [{ kind: "Return", to: "hand" }]] }],
    ],
    [
      "Place 1 of your [Harbormon] from in play or from your hand under this Digimon as its bottom digivolution card.",
      [{ kind: "PlaceUnder", mixedSources: { battleAreaPermanents: true, hand: true }, position: "bottom" }],
    ],
    [
      "Place the top 2 cards of your deck face down as this Digimon's bottom digivolution cards.",
      [{ kind: "PlaceUnder", target: { count: 2 }, fromDeckTop: true, faceDown: true, position: "bottom" }],
    ],
    [
      "Place the top card of your Digi-Egg deck under this Digimon.",
      [{ kind: "PlaceUnder", fromEggDeck: true, target: { isSelf: true } }],
    ],
    [
      "Delete your opponent's Digimon until they have as many as your security cards.",
      [{ kind: "DeleteUntilCount", untilCountSource: "mineSecurityCount" }],
    ],
    [
      "You may activate 1 of this Digimon's [Security] effects.",
      [{ kind: "ReactivateEffect", fromTrigger: "Security", count: 1, optional: true }],
    ],
    [
      "Declare 1 card category. Reveal the top card of your deck. If it's the declared category, add it to your hand.",
      [
        {
          kind: "Modal",
          choose: 1,
          labels: ["Digimon", "Tamer", "Option"],
          options: [revealOne("Digimon"), revealOne("Tamer"), revealOne("Option")],
        },
      ],
    ],
    [
      "Search your security stack for 1 [Harbormon], add it to your hand, then shuffle your security stack.",
      [findHarbormon, shuffle],
    ],
    [
      "<Draw 1>. Then, search your security stack for 1 [Harbormon], reveal it, and add it to your hand. Then, shuffle your security stack.",
      [draw, findHarbormon, shuffle],
    ],
    [
      "Reveal the top 3 cards of your deck. Add 1 [Harbor] trait card among them to your hand. If you added a card, gain 1 memory. Return the rest to the bottom of your deck.",
      [
        { kind: "RevealAdd", revealCount: 3, add: [{ count: 1, filter: harbor }], rest: "deckBottom" },
        { ...gain, condition: { kind: "ifThisEffectActed" } },
      ],
    ],
    [
      "Look at the top card of your deck. You may place it at the bottom of your deck.",
      [{ kind: "RevealAdd", revealCount: 1, isPrivate: true, add: [], rest: "deckTopOrBottom" }],
    ],
    [
      "Trash the top card of your deck. If you have a [Harbormon], you may draw 1 instead.",
      [
        {
          kind: "Modal",
          options: [[{ kind: "TrashTopDeck", amount: 1 }], [draw]],
          optionConditions: [null, { kind: "youHave" }],
        },
      ],
    ],
    [
      "Trash the top card of your security stack, <Draw 1> and gain 1 memory.",
      [{ ...trashSecurity, controller: "mine" }, draw, gain],
    ],
    [
      "For every 3 of this Digimon's digivolution cards, activate 1 of the effects below:・Gain 1 memory.・Trash your opponent's top security card.",
      [
        {
          kind: "Modal",
          choose: 1,
          options: [[gain], [trashSecurity]],
          chooseScaling: { per: 3, unit: "digivolutionCards" },
        },
      ],
    ],
    [
      "<Draw 1>. Then, activate 1 of the effects below:・Gain 1 memory.・Trash your opponent's top security card.",
      [draw, { kind: "Modal", choose: 1, options: [[gain], [trashSecurity]] }],
    ],
  ])("%s", async (effectText, actions) => {
    expect(await readActions(`[On Play] ${effectText}`)).toMatchObject(actions);
  });

  it("applies the effect to an opponent's Digimon that leaves the breeding area", async () => {
    const effectText =
      "[Opponent's Turn] When one of your opponent's Digimon moves from the breeding area to the battle area, it gains <Security Attack -1> for the turn.";
    expect(await readActions(effectText)).toMatchObject([
      { kind: "SubTrigger", event: "whenOpponentMovedFromBreeding", actions: [{ kind: "GainKeyword" }] },
    ]);
  });
});

describe("refusing close wordings that the engine cannot follow", () => {
  it.each([
    "Look at the top card of your security stack.",
    "Flip your top security card face up.",
    "Reveal the top card of your security stack. If it's a Tamer card, <Draw 1>.",
    "Your opponent reveals their hand.",
    "Place the top card of your deck face up at the bottom of your security stack.",
    "Place the top card of your deck under this Digimon.",
    "Place the top card of your deck face up under this Digimon.",
    "Return all cards from your trash to your deck.",
    "Return 1 card from your security stack to your hand.",
    "Search your security stack for 1 [Harbormon] and add it to your hand.",
    "Reveal all of your opponent's security cards, and trash 1 of them.",
    "Declare 1 card color. Reveal the top card of your deck. If it's the declared color, add it to your hand.",
    "Reveal the top 3 cards of your deck. Add 1 [Harbor] trait card among them to your hand. If you added a card, trash the top card of your deck. Return the rest to the bottom of your deck.",
    "If you have a [Harbormon], <Draw 1>. Then, activate 1 of the effects below:・Gain 1 memory.・Trash your opponent's top security card.",
    "For every 3 of this Digimon's digivolution cards, activate 2 of the effects below:・Gain 1 memory.・<Draw 1>.・Trash your opponent's top security card.",
    "Each player trashes cards in their hand.",
  ])("%s", async (effectText) => {
    expect(await readActions(`[On Play] ${effectText}`)).toBeUndefined();
  });

  it("gives up quickly on a long list of security placements", async () => {
    const effectText = `[On Play] Place 1 ${"[Harbormon] from your hand or ".repeat(60)}on top of your security stack.`;
    const start = performance.now();
    expect(await readActions(effectText)).toBeUndefined();
    expect(performance.now() - start).toBeLessThan(2000);
  });
});
