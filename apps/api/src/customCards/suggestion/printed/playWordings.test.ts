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

type PrintedEffect = { actions?: unknown[] };

async function readActions(effectText: string): Promise<unknown[] | undefined> {
  const { isComplete, script } = await suggestScript({ index, request: { effectText } });
  const effects = isComplete && script !== null ? (JSON.parse(script) as ScriptPiece).effects : undefined;
  return (effects as PrintedEffect[] | undefined)?.flatMap(({ actions = [] }) => actions);
}

const self = { filter: { isSelfRef: true }, count: 1, isSelf: true };
const harbor = { nameOrTrait: [{ match: "trait", tokens: ["Harbor"] }] };
const harbormon = { nameOrTrait: [{ match: "nameExact", tokens: ["Harbormon"] }] };
const ownDigimon = { controller: "mine", kind: ["Digimon"] };
const digimon = { kind: ["Digimon"] };
const free = { payCost: false, optional: true };
const oneRed = { kind: "PlayWithoutCost", target: { filter: { ...digimon, colors: ["Red"] }, count: 1 }, ...free };

describe("reading plays and uses", () => {
  it.each<[string, object[]]>([
    [
      "You may play 1 Digimon card with a play cost of 4 or less from your security stack without paying the cost.",
      [{ kind: "PlayWithoutCost", target: { filter: { ...digimon, playCostLte: 4 } }, from: ["security"], ...free }],
    ],
    [
      "You may play a level 3 Digimon from your hand for free.",
      [{ kind: "PlayWithoutCost", target: { filter: { ...digimon, levels: [3] }, count: 1 }, from: ["hand"], ...free }],
    ],
    [
      "You may play [Harbormon] from your hand or trash without paying the cost.",
      [{ kind: "PlayWithoutCost", target: { filter: harbormon, count: 1 }, from: ["hand", "trash"], ...free }],
    ],
    [
      "You may play 1 level 4 Digimon card and 1 Tamer card from your hand without paying the costs.",
      [
        { kind: "PlayWithoutCost", target: { filter: { ...digimon, levels: [4] } }, from: ["hand"], ...free },
        { kind: "PlayWithoutCost", target: { filter: { kind: ["Tamer"] } }, from: ["hand"], ...free },
      ],
    ],
    [
      "You may play 1 level 4 or lower Digimon card from your Digimon's digivolution cards without paying the cost.",
      [{ kind: "PlayWithoutCost", target: { filter: { hostFilter: ownDigimon } }, from: ["digivolutionCards"] }],
    ],
    [
      "You may play 1 level 4 or lower Digimon card from this Digimon's link cards without paying the cost.",
      [{ kind: "PlayWithoutCost", target: { filter: { hostFilter: { isSelfRef: true } } }, from: ["linked"] }],
    ],
    [
      "You may play 1 [Harbor] trait Digimon card from your trash to your empty breeding area without paying the cost.",
      [{ kind: "PlayWithoutCost", target: { filter: { ...digimon, ...harbor } }, from: ["trash"], breeding: true }],
    ],
    [
      "You may play 1 card with the [Harbor] trait with a play cost of 4 or less from your hand without paying the cost.",
      [{ kind: "PlayWithoutCost", target: { filter: { ...harbor, playCostLte: 4 } }, from: ["hand"], ...free }],
    ],
    [
      "You may play 1 red Digimon card from your trash without paying the cost. [On Play] effects on Digimon played by this effect don't activate.",
      [{ ...oneRed, from: ["trash"], suppressOnPlayEffects: true }],
    ],
    [
      "You may play 1 red Digimon card from your trash without paying the cost. This effect can't play [Harbormon].",
      [{ kind: "PlayWithoutCost", target: { filter: { excludeNameOrTrait: harbormon.nameOrTrait } }, from: ["trash"] }],
    ],
    [
      "You may play 1 red Digimon card from your hand with the play cost reduced by 3. This effect can't play cards with the same name as any of your Digimon.",
      [{ kind: "PlayWithoutCost", payCost: true, reduceCostBy: 3, notSameNameAs: ["battleArea"] }],
    ],
    [
      "If you have a Tamer, you may play 1 red Digimon card from your trash without paying the cost. This effect can't play cards with the same name as any of your Digimon.",
      [{ ...oneRed, from: ["trash"], notSameNameAs: ["battleArea"], condition: { kind: "youHave" } }],
    ],
    [
      "You may play 1 [Harbormon] from your hand to your breeding area for a play cost of 3.",
      [{ target: { filter: { ...harbormon, ...digimon }, count: 1 }, payCost: true, costOverride: 3, breeding: true }],
    ],
    [
      "You may play 1 Tamer card from your hand without paying the cost. This effect can't play cards with the same name as any of your Tamers.",
      [
        {
          target: { filter: { kind: ["Tamer"], excludeSameNameAsOwnTamers: true }, count: 1 },
          from: ["hand"],
          ...free,
        },
      ],
    ],
    [
      "If you don't have a [Harbormon] in play, you may play one from your hand without paying its cost.",
      [{ kind: "PlayWithoutCost", target: { filter: harbormon, count: 1 }, condition: { kind: "youHaveNone" } }],
    ],
    [
      "You may use 1 Option card from your hand without paying the cost, ignoring its color requirements.",
      [{ kind: "UseOptionWithoutCost", from: ["hand"], payCost: false, waiveColorRequirement: true }],
    ],
    [
      "Your opponent may play 1 Tamer card from their hand without paying the cost.",
      [
        {
          kind: "PlayWithoutCost",
          target: { filter: { controller: "opponent", kind: ["Tamer"] }, chooser: "opponent" },
        },
      ],
    ],
    [
      "You may use 1 Option card in your trash with its cost reduced by 3.",
      [{ kind: "UseOptionWithoutCost", filter: { kind: ["Option"] }, from: ["trash"], payCost: true, reduceCostBy: 3 }],
    ],
    [
      "Search your security stack for 1 yellow Digimon card and play it without paying the cost. Shuffle your security stack.",
      [
        {
          kind: "SearchSecurity",
          target: { filter: { ...digimon, colors: ["Yellow"] }, count: 1 },
          then: { kind: "PlayWithoutCost", source: "security", payCost: false },
        },
        { kind: "SecurityManipulation", op: "shuffle", controller: "mine" },
      ],
    ],
  ])("%s", async (sentence, actions) => {
    expect(await readActions(`[On Play] ${sentence}`)).toMatchObject(actions);
  });
});

describe("reading plays of this card itself", () => {
  it.each<[string, object]>([
    [
      "[Hand] [Main] By suspending 1 of your Tamers, play this card with the play cost reduced by 3.",
      { from: ["hand"], payCost: true, reduceCostBy: 3, cost: { kind: "suspend" } },
    ],
    [
      "[Hand] [Main] By trashing 1 card in your hand, play this card with the play cost reduced by 3.",
      { from: ["hand"], payCost: true, reduceCostBy: 3, cost: { kind: "trash", target: { filter: { zone: "hand" } } } },
    ],
    [
      "[On Deletion] By returning 1 card from your trash to the bottom of the deck, play this card without paying the cost.",
      { from: ["trash"], payCost: false, cost: { kind: "return", target: { filter: { zone: "trash" } } } },
    ],
    [
      "[On Deletion] You may play this card from your trash to the breeding area without paying the cost.",
      { from: ["trash"], breeding: true, ...free },
    ],
  ])("%s", async (effectText, action) => {
    const actions = await readActions(effectText);
    expect(actions).toMatchObject([{ kind: "PlayWithoutCost", target: self, ...action }]);
  });

  it("plays the checked card instead of battling with it", async () => {
    const { script } = await suggestScript({
      index,
      request: { securityEffectText: "[Security] Play this card without battling and without paying the cost." },
    });
    expect(JSON.parse(script ?? "{}")).toMatchObject({
      effects: [{ trigger: "Security", actions: [{ target: self, from: ["security"], withoutBattle: true }] }],
    });
  });
});

describe("following the Digimon that an effect played or digivolved", () => {
  const played = { filter: { boundRef: "playedDigimon" } };

  it.each<[string, object[]]>([
    [
      "You may play 1 red Digimon card from your trash without paying the cost. At turn end, delete the Digimon this effect played.",
      [oneRed, { kind: "DelayedDeletePlayed", timing: "endOfCurrentTurn" }],
    ],
    [
      "You may play 1 red Digimon card from your hand without paying the cost. That Digimon gains <Rush> and is deleted at the end of the turn.",
      [
        { ...oneRed, bindResultAs: "playedDigimon" },
        { kind: "GainKeyword", keyword: { keyword: "Rush" }, target: { ...played, count: 1 }, duration: "forTheTurn" },
        { kind: "DelayedDeletePlayed", timing: "endOfCurrentTurn" },
      ],
    ],
    [
      "If you have a Tamer, you may play 1 red Digimon card from your hand without paying the cost. At the end of the turn, delete it.",
      [
        {
          kind: "ConditionalBranch",
          condition: { kind: "youHave" },
          ifTrue: [oneRed, { kind: "DelayedDeletePlayed", timing: "endOfCurrentTurn" }],
        },
      ],
    ],
    [
      "Play 1 [Familiar] Token. At the end of your opponent's turn, delete that token.",
      [
        { kind: "PlayToken", tokens: ["Familiar"], count: 1 },
        { kind: "DelayedDelete", timing: "endOfOpponentTurn" },
      ],
    ],
    [
      "You may play 2 level 3 Digimon cards from your trash without paying the cost. Then, all Digimon played by this effect gain <Rush> for the turn.",
      [
        { kind: "PlayWithoutCost", target: { count: 2 }, bindResultAs: "playedDigimon" },
        { kind: "GainKeyword", keyword: { keyword: "Rush" }, target: { ...played, count: "all" } },
      ],
    ],
    [
      "1 of your Digimon may digivolve into a Digimon card in the hand without paying the cost. Then, the Digimon this effect digivolved gains <Blocker> until the end of your opponent's turn.",
      [
        {
          kind: "Digivolve",
          target: { filter: ownDigimon, count: 1 },
          from: ["hand"],
          bindResultAs: "digivolvedDigimon",
        },
        { kind: "GainKeyword", target: { filter: { boundRef: "digivolvedDigimon" }, count: 1 } },
      ],
    ],
  ])("%s", async (sentence, actions) => {
    expect(await readActions(`[On Play] ${sentence}`)).toMatchObject(actions);
  });
});

describe("reading digivolutions, links and other plays", () => {
  const hand = { kind: "Digivolve", from: ["hand"], optional: true };

  it.each<[string, object[]]>([
    [
      "[On Play] If you have a [Harbormon], you may digivolve it into a level 5 Digimon card in your hand without paying the cost.",
      [{ ...hand, target: { filter: harbormon, count: 1 }, into: { ...digimon, levels: [5] }, payCost: false }],
    ],
    [
      "[On Play] 1 of your Digimon on the field may digivolve into a [Harbor] trait Digimon card in the hand with the digivolution cost reduced by 2.",
      [{ ...hand, target: { filter: ownDigimon, orFilters: [{ ...ownDigimon, zone: "breeding" }] }, reduceCost: 2 }],
    ],
    [
      "[On Play] This Digimon may digivolve into [Harbormon] in the trash, ignoring its level.",
      [{ kind: "Digivolve", target: self, into: harbormon, from: ["trash"], ignoreLevelRequirement: true }],
    ],
    [
      "[On Play] By trashing 1 card in your hand, <Draw 1>. After, this Digimon may digivolve into [Harbormon] in the hand without paying the cost.",
      [{ kind: "CostGatedBlock", cost: { kind: "trash" }, actions: [{ kind: "Draw" }, { ...hand, into: harbormon }] }],
    ],
    [
      "[Main] The next time one of your red Digimon would digivolve this turn, reduce the digivolution cost by 2.",
      [{ kind: "CostModifier", costType: "digivolve", amount: 2, target: { count: "all" }, once: true }],
    ],
    [
      "[On Play] You may DNA digivolve this Digimon and 1 of your other Digimon into a level 6 Digimon card in your hand.",
      [
        {
          kind: "DnaDigivolve",
          materials: [{ filter: { isSelfRef: true } }, { filter: { ...ownDigimon, excludeSelf: true } }],
          into: { ...digimon, levels: [6], zone: "hand" },
        },
      ],
    ],
    [
      "[Main] 1 of your level 6 Digimon and 1 Digimon card in the trash may DNA digivolve into a level 7 Digimon card in your hand.",
      [
        {
          kind: "DnaDigivolve",
          materials: { filter: { ...ownDigimon, levels: [6] }, count: 1 },
          looseMaterials: { filter: ownDigimon, count: 1, from: ["trash"] },
          into: { ...digimon, levels: [7], zone: "hand" },
        },
      ],
    ],
    [
      "[On Play] You may link 1 [Harbor] trait card from your hand or trash to 1 of your Digimon without paying the cost.",
      [
        {
          kind: "Link",
          target: { filter: harbor },
          from: ["hand", "trash"],
          recipient: { filter: ownDigimon, count: 1 },
        },
      ],
    ],
    [
      "[Main] You may link this Digimon to 1 of your other Digimon without paying the cost.",
      [{ kind: "Link", target: self, recipient: { filter: { ...ownDigimon, excludeSelf: true }, count: 1 } }],
    ],
    [
      "[Your Turn] This Digimon may digivolve into [Harbormon] for a digivolution cost of 3, ignoring digivolution requirements.",
      [{ ...hand, target: self, into: harbormon, payCost: true, costOverride: 3, ignoreRequirements: true }],
    ],
    ["[On Play] You may hatch in your breeding area.", [{ kind: "Hatch", optional: true }]],
    ["[On Play] You may <Mind Link> with 1 of your red Digimon.", [{ kind: "MindLink", optional: true }]],
    ["[On Play] Look at the top 3 cards of your deck.", [{ kind: "Look", zone: "deck", count: 3 }]],
  ])("%s", async (effectText, actions) => {
    expect(await readActions(effectText)).toMatchObject(actions);
  });
});

describe("reading reveals", () => {
  const purpleTamer = { colors: ["Purple"], kind: ["Tamer"] };

  it.each<[string, object]>([
    [
      "Reveal the top 4 cards of your deck. Add 1 [Harbor] trait card or purple Tamer card among them to the hand and trash 1 such card. Return the rest to the bottom of the deck.",
      {
        rest: "deckBottom",
        add: [
          { filter: { or: [harbor, purpleTamer] }, count: 1, to: "hand" },
          { filter: { or: [harbor, purpleTamer] }, count: 1, to: "trash" },
        ],
      },
    ],
    [
      "Reveal the top 3 cards of your deck. Add 1 card with [Harbor] in its traits, [Harbormon], or [Kai Storm] among them to the hand. Trash the rest.",
      {
        rest: "trash",
        add: [{ filter: harbor, orFilters: [{ nameOrTrait: [{ tokens: ["Harbormon", "Kai Storm"] }] }], to: "hand" }],
      },
    ],
    [
      "Reveal the top card of your deck. If that card is a Digimon card, add it to your hand. Otherwise, trash it.",
      { revealCount: 1, rest: "trash", add: [{ filter: digimon, count: 1, to: "hand" }] },
    ],
  ])("%s", async (sentence, action) => {
    expect(await readActions(`[On Play] ${sentence}`)).toMatchObject([{ kind: "RevealAdd", ...action }]);
  });

  const tamer = { kind: ["Tamer"] };

  it.each<[string, object]>([
    [
      "Look at the top 3 cards of your deck. Add 1 of them to your hand and return the rest to the bottom of the deck.",
      { revealCount: 3, add: [{ filter: {}, count: 1, to: "hand" }], rest: "deckBottom" },
    ],
    [
      "Look at the top 5 cards of your deck, add 1 Tamer card from among them to your hand, then put the rest on the bottom of your deck in any order.",
      { revealCount: 5, add: [{ filter: tamer, count: 1, to: "hand" }], rest: "deckBottom" },
    ],
    [
      "Look at the top 3 cards of your deck. Add 1 Tamer card among them to the hand. Trash the rest.",
      { revealCount: 3, add: [{ filter: tamer, count: 1, to: "hand" }], rest: "trash" },
    ],
  ])("keeps the look private: %s", async (sentence, action) => {
    expect(await readActions(`[On Play] ${sentence}`)).toMatchObject([
      { kind: "RevealAdd", isPrivate: true, ...action },
    ]);
  });

  it("shows revealed cards to both players", async () => {
    const [reveal] = (await readActions(
      "[On Play] Reveal the top 3 cards of your deck. Add 1 Tamer card among them to the hand. Trash the rest.",
    ))!;
    expect(reveal).not.toHaveProperty("isPrivate");
  });
});

describe("reading a discount for the next play", () => {
  it.each([
    "Reduce the play cost of the next Digimon you play this turn by 2.",
    "The next Digimon you play this turn costs 2 less.",
    "The play cost of the next Digimon you play this turn is reduced by 2.",
    "The next time you play a Digimon this turn, reduce the play cost by 2.",
  ])("%s", async (sentence) => {
    expect(await readActions(`[On Play] ${sentence}`)).toEqual([
      expect.objectContaining({
        kind: "Replacement",
        event: "wouldBePlayed",
        mode: "reduceCost",
        amount: 2,
        sourceFilter: { ...digimon, controller: "mine" },
        duration: "forTheTurn",
        consumeOnActivate: true,
      }),
    ]);
  });

  it.each([
    "Reduce the play cost of the next Digimon your opponent plays this turn by 2.",
    "Reduce the play cost of the next Digimon you play by 2.",
  ])("leaves for the author: %s", async (sentence) => {
    expect(await readActions(`[On Play] ${sentence}`)).toBeUndefined();
  });
});

describe("refusing plays that miss a fact", () => {
  it.each([
    "[On Play] You may play 1 Digimon card.",
    "[On Play] You may play Digimon cards from your hand without paying the cost.",
    "[On Play] You may play 1 level 3 [Harbor] card from your hand without paying the cost.",
    "[End of Your Turn] You may play this card without paying the cost.",
    "[On Deletion] You may play 1 [Harbormon] from your hand or this Digimon's digivolution cards without paying the cost.",
    "[On Deletion] If this Digimon has 3 or more digivolution cards, play 1 [Harbormon] from its digivolution cards without paying the cost.",
    "[On Play] Delete 1 of your opponent's Digimon with a play cost of 4 or less. At the end of the turn, delete it.",
    "[On Play] You may play 1 red Digimon card from your hand without paying the cost. That Digimon gains <Rush> and is deleted at the end of your opponent's turn.",
    "[On Play] You may link this Digimon to 1 of your Digimon without paying the cost.",
    "[On Play] Look at the top 3 cards of your deck. Add 1 among them to the hand.",
    "[On Play] Look at the top card of your opponent's deck.",
  ])("%s", async (effectText) => {
    expect(await readActions(effectText)).toBeUndefined();
  });
});
