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

const harborTrait = { nameOrTrait: [{ match: "trait", tokens: ["Harbor"] }] };
const harbormon = { nameOrTrait: [{ match: "nameExact", tokens: ["Harbormon"] }] };
const harborNamed = { nameOrTrait: [{ match: "name", tokens: ["Harbormon"] }] };
const mine = (filter: object = {}) => ({ filter: { kind: ["Digimon"], controller: "mine", ...filter } });
const theirs = (filter: object = {}) => ({ filter: { kind: ["Digimon"], controller: "opponent", ...filter } });
const self = { filter: { isSelfRef: true }, isSelf: true };
const chosen = (selectionRef: string, attr: string, op: string) => ({ relativeTo: { attr, op, selectionRef } });
const draw = (amount: number, rest: object = {}) => ({ kind: "Draw", controller: "mine", amount, ...rest });
const perCount = (countSource: string) => ({ scaling: { per: 1, unit: "namedCount", countSource } });
const faceDownSources = { per: 1, unit: "selfFaceDownDigivolutionCards" };

describe("reading the last wordings about security, deck, hand and trash", () => {
  it.each<[string, object[]]>([
    [
      "Trash 2 cards from the top of your opponent's deck.",
      [{ kind: "TrashTopDeck", controller: "opponent", amount: 2 }],
    ],
    [
      "<Recovery +2 (Deck)>. This effect can't increase the number of cards in your security stack to 5 or more.",
      [{ kind: "SecurityManipulation", op: "addTop", source: "deck", amount: 2, maxSecurity: 4 }],
    ],
    [
      "You may trash any number of cards from the top of your security stack until you have 2 or more remaining to <Draw 1> for each security card you trashed.",
      [
        { kind: "SecurityManipulation", op: "trashTop", leaveCount: 2, upTo: true, trackCount: "trashedSecurityCount" },
        draw(1, perCount("trashedSecurityCount")),
      ],
    ],
    [
      "Reveal 1 card in your hand. If it's red, place it at the bottom of your security stack face down. If it's not, return it to the hand.",
      [{ kind: "HandRevealAdd", target: { count: 1 }, securityFilter: { colors: ["Red"] }, toTop: false }],
    ],
    [
      "Your opponent trashes 3 cards in their hand or security stack. Then, delete 2 of their Digimon. For each security card this effect trashed, reduce the number of Digimon deleted by 1.",
      [
        { kind: "Trash", chooser: "opponent", target: { filter: { zone: ["hand", "security"] }, count: 3 } },
        { kind: "Delete", target: { count: 2, countModifier: { amount: -1, ...perCount("trashedSecurityCount") } } },
      ],
    ],
    [
      "Choose 2 cards in your opponent's hand without looking and place them as any of their Digimon's bottom digivolution cards.",
      [
        {
          kind: "PlaceUnder",
          blind: true,
          target: { filter: { controller: "opponent", zone: "hand" }, count: 2 },
          underFilter: { kind: ["Digimon"], controller: "opponent" },
        },
      ],
    ],
    [
      "1 of your opponent's Digimon gets -5000 DP until their turn ends. For each card in both players' security stacks, add 2000 to this effect's DP reduction.",
      [{ kind: "ModifyDP", amount: -5000, scaling: { filter: { controller: "any" }, unit: "security", bonus: 2000 } }],
    ],
    [
      "Declare 1 card category. Then, reveal the top card of your opponent's deck. If that card is of the declared category, 1 of your Digimon isn't affected by the effects of that card category for the turn. Return the revealed card to the top or the bottom of your opponent's deck.",
      [
        {
          kind: "DeclareCategoryImmunity",
          target: mine(),
          controller: "opponent",
          duration: "forTheTurn",
        },
      ],
    ],
    [
      "Return all cards from your or your opponent's trash to the bottom of the deck. If this effect returned a red level 4 card, <Draw 2>.",
      [
        {
          kind: "Modal",
          options: [
            [{ kind: "Return", target: { filter: { controller: "mine" } }, bindResultAs: "returnedCard" }],
            [{ kind: "Return", target: { filter: { controller: "opponent" } }, bindResultAs: "returnedCard" }],
          ],
        },
        draw(2, { condition: { kind: "bindingContains", filter: { colors: ["Red"], levels: [4] } } }),
      ],
    ],
    [
      "Return all cards with [Harbor] in their traits and all Tamer cards from both players' trashes to the bottom of their owners' decks. If 5 or more cards were returned using this effect, <Draw 1>.",
      [
        {
          kind: "Return",
          target: { filter: { ...harborTrait, controller: "any" }, orFilters: [{ kind: ["Tamer"] }], count: "all" },
          trackCount: "returnedCount",
        },
        draw(1, { condition: { kind: "namedCountAtLeast", count: 5, countSource: "returnedCount" } }),
      ],
    ],
    [
      "You may place 1 [Harbormon] and 1 [Pilotmon] from your trash in this card's digivolution cards in any order. If you place 2 cards with this effect, <Draw 2>.",
      [
        {
          kind: "PlaceUnder",
          target: { count: 2, requiredNamesExactUpTo: ["Harbormon", "Pilotmon"] },
          optional: true,
          trackCount: "placedCount",
        },
        draw(2, { condition: { kind: "allOf" } }),
      ],
    ],
  ])("%s", async (effectText, actions) => {
    expect(await readActions(`[On Play] ${effectText}`)).toMatchObject(actions);
  });
});

describe("reading the last wordings about revealed cards", () => {
  it.each<[string, object[]]>([
    [
      "Reveal the top 5 cards of your deck. Add 1 card that is either red with [Harbormon] in its name or with [Harbor] in its traits among them to your hand. Place the rest at the bottom of your deck in any order.",
      [
        {
          kind: "RevealAdd",
          revealCount: 5,
          add: [{ count: 1, filter: { or: [{ colors: ["Red"], ...harborNamed }, harborTrait] } }],
          rest: "deckBottom",
        },
      ],
    ],
    [
      "Reveal the top 4 cards of your deck. For each [Harbor] trait card among them, gain 1 memory. Return the revealed cards to the top or the bottom of the deck.",
      [
        { kind: "RevealAdd", revealCount: 4, add: [], rest: "deckTopOrBottom" },
        { kind: "GainMemory", amount: 1, scaling: { per: 1, filter: { ...harborTrait, zone: "revealed" } } },
      ],
    ],
    [
      "Reveal the top 4 cards of your deck. You may play 1 play cost 3 or lower [Harbor] trait card among them without paying the cost. For each of this Digimon's face-down digivolution cards, add 1 to this effect's play cost maximum. Trash the rest.",
      [
        {
          kind: "RevealAdd",
          add: [{ to: "play", filter: { ...harborTrait, playCostLte: 3, playCostLteScaling: faceDownSources } }],
          rest: "trash",
        },
      ],
    ],
    [
      "Reveal the top 4 cards of your deck. You may play any number of Digimon cards with [Harbormon] in their names whose play costs add up to 8 or less among them without paying their memory costs. Suspend 1 of your opponent's Digimon for each Digimon played with this effect. Trash the remaining cards.",
      [
        {
          kind: "RevealAdd",
          add: [{ filter: harborNamed, count: "all", to: "play", totalPlayCostBudget: 8 }],
          trackPlayedCount: "playedCount",
        },
        { kind: "Suspend", target: theirs(), ...perCount("playedCount") },
      ],
    ],
    [
      "Reveal the top 4 cards of your deck. You may digivolve 1 of your Digimon into 1 red Digimon card among them without paying its memory cost. If you don't, add 1 Tamer card among them to your hand. Place the remaining cards at the bottom of your deck in any order.",
      [
        {
          kind: "RevealAdd",
          digivolveOption: { into: { colors: ["Red"] }, target: mine(), payCost: false, optional: true },
          add: [{ filter: { kind: ["Tamer"] }, to: "hand", ifDigivolveDeclined: true }],
        },
      ],
    ],
  ])("%s", async (effectText, actions) => {
    expect(await readActions(`[On Play] ${effectText}`)).toMatchObject(actions);
  });
});

describe("reading the last wordings about costs and chosen cards", () => {
  it.each<[string, object[]]>([
    [
      "Delete 1 of your opponent's Digimon with the lowest DP. If a Digimon with 5000 DP or more is deleted by this effect, <Draw 2>.",
      [
        { kind: "SelectBind", target: { ...theirs({ superlative: "lowestDP" }), bindAs: "weighedDigimon" } },
        {
          kind: "ConditionalBranch",
          condition: { kind: "lastTargetDpAtLeast", value: 5000 },
          ifTrue: [{ kind: "Delete" }, draw(2, { condition: { kind: "ifThisEffectActed" } })],
          ifFalse: [{ kind: "Delete", target: { fromSelectionRef: "weighedDigimon" } }],
        },
      ],
    ],
    [
      "Choose 1 opponent's Digimon and delete the chosen Digimon and all of your opponent's Digimon with the same play cost.",
      [
        { kind: "SelectBind", target: theirs() },
        { kind: "Delete", target: { ...theirs(chosen("chosenDigimon", "playCost", "eq")), count: "all" } },
      ],
    ],
    [
      "You may delete 1 of your Tamers and all of your opponent's Digimon with the highest DP.",
      [
        { kind: "SelectBind", target: mine({ kind: ["Tamer"] }), optional: true, abortOnDecline: true },
        {
          kind: "Delete",
          target: { filter: { boundRef: "chosenDigimon" } },
          additionalSimultaneousTargets: [{ ...theirs({ superlative: "highestDP" }), count: "all" }],
        },
      ],
    ],
    [
      "If you have a Tamer, choose 1 of your Digimon. If your opponent has no Digimon with as many or more digivolution cards as the chosen Digimon, unsuspend it.",
      [
        { kind: "SelectBind", target: mine() },
        {
          kind: "Unsuspend",
          condition: {
            kind: "allOf",
            conditions: [
              { kind: "youHave" },
              { kind: "opponentHasNone", ...theirs(chosen("chosenDigimon", "digivolutionCount", "gte")) },
            ],
          },
        },
      ],
    ],
    [
      "Return 1 of your opponent's Digimon with as high or lower a level as 1 of your Digimon with [Harbormon] in its text to the bottom of the deck.",
      [
        { kind: "SelectBind", target: mine({ nameOrTrait: [{ match: "text", tokens: ["Harbormon"] }] }) },
        { kind: "Return", target: theirs(chosen("chosenDigimon", "level", "lte")), to: "deckBottom" },
      ],
    ],
    [
      "By returning 1 of your Digimon to the bottom of the deck, delete 1 of your opponent's Digimon with level equal to or lower to your Digimon.",
      [{ kind: "Delete", target: theirs({ levelLte: "movedCard" }), cost: { kind: "return", storeAs: "movedCard" } }],
    ],
    [
      "Return all of the digivolution cards under 1 of your opponent's Digimon to their owner's deck in any order, and return that Digimon to the bottom of its owner's deck.",
      [{ kind: "Return", target: theirs(), to: "deckBottom", returnDigivolutionCardsFirst: true }],
    ],
    [
      "By returning 3 cards from your opponent's trash to the bottom of the deck, for the turn, this Digimon gets +2000 DP and, to 1 of their Digimon, give -3000 DP for each of those returned cards' colors.",
      [
        {
          kind: "CostGatedBlock",
          cost: { kind: "return", target: { count: 3 }, trackColors: "returnedCardColors" },
          actions: [
            { kind: "ModifyDP", target: self, amount: 2000 },
            { kind: "ModifyDP", target: theirs(), amount: -3000, ...perCount("returnedCardColors") },
          ],
        },
      ],
    ],
    [
      "By placing 1 card in your hand face down as this Digimon's bottom digivolution card, for each of its face-down digivolution cards, <Draw 1>.",
      [draw(1, { scaling: faceDownSources, cost: { kind: "place", host: "self", faceDown: true } })],
    ],
    [
      "By placing 1 [Harbor] trait Digimon card from your hand as any of your Digimon's bottom digivolution card, or face down under any of your red Tamers, <Draw 2>.",
      [
        draw(2, {
          cost: {
            kind: "place",
            target: { ...mine(harborTrait), from: ["hand"] },
            host: { ...mine(), orFilters: [{ kind: ["Tamer"], colors: ["Red"] }] },
            faceDownUnderTamer: true,
          },
        }),
      ],
    ],
    [
      "You may have this Digimon battle 1 of their Digimon. Compare the number of digivolution cards instead of DP in this battle.",
      [{ kind: "Battle", attacker: self, target: theirs(), comparison: "digivolutionCards", optional: true }],
    ],
    [
      "1 of your red Digimon gains <Blocker> for the turn. When played from digivolution cards, you may place 1 red level 4 or lower Digimon card from your hand under that Digimon as its bottom digivolution card.",
      [
        { kind: "GainKeyword", target: { bindAs: "testedDigimon" } },
        {
          kind: "PlaceUnder",
          underSelectionRef: "testedDigimon",
          condition: { kind: "playedFromZone", zone: "digivolutionCards" },
        },
      ],
    ],
  ])("%s", async (effectText, actions) => {
    expect(await readActions(`[On Play] ${effectText}`)).toMatchObject(actions);
  });
});

describe("reading the last wordings about played and digivolved cards", () => {
  it.each<[string, object[]]>([
    [
      "Trash 2 cards from the top of your deck. Then, you may play 1 [Harbormon] from your trash for its memory cost. If you play a Digimon card with DigiXros requirements by this effect, you may also place cards from your trash in digivolution cards for a DigiXros.",
      [
        { kind: "TrashTopDeck", amount: 2 },
        {
          kind: "PlayFromZone",
          target: { filter: harbormon },
          from: ["trash"],
          payCost: true,
          digiXrosMaterialsFrom: ["trash"],
        },
      ],
    ],
    [
      "You may play 1 Digimon card with a play cost of 4 or less from your hand without paying the cost. For each digivolution card under 1 of your [Harbormon], add 2 to the maximum play cost you may play with this effect.",
      [
        {
          kind: "PlayWithoutCost",
          target: {
            filter: {
              playCostLte: 4,
              playCostLteScaling: { filter: harbormon, unit: "digivolutionCardsOfFiltered", bonus: 2 },
            },
          },
        },
      ],
    ],
    [
      "By returning 2 [Harbormon] from your trash to the bottom of the deck, you may play 3 level 4 or lower Digimon cards from your trash without paying the costs. This effect can't play cards of the same name.",
      [{ kind: "PlayWithoutCost", target: { count: 3, upTo: true, distinctNames: true }, cost: { kind: "return" } }],
    ],
    [
      "By returning 1 Tamer card from your opponent's trash to the bottom of the deck, you may play 1 Tamer card with the same color as the card this effect returned from your hand without paying the cost.",
      [
        {
          kind: "PlayWithoutCost",
          target: { filter: { kind: ["Tamer"], sameColorAsReturned: true } },
          cost: { kind: "return", target: { filter: { controller: "opponent", zone: "trash" } } },
        },
      ],
    ],
    [
      "You may play up to 2 Digimon cards with [Harbormon] in their names and up to 5 total play cost from your hand without paying the costs. By returning 4 cards with [Harbormon] in their names from your trash to the bottom of the deck, add 3 to the play cost maximum.",
      [
        {
          kind: "Modal",
          choose: 1,
          options: [
            [{ kind: "PlayWithoutCost", target: { count: 2, totalPlayCostBudget: 5 } }],
            [{ kind: "PlayWithoutCost", target: { totalPlayCostBudget: 8 }, cost: { kind: "return" } }],
          ],
        },
      ],
    ],
    [
      "You may play 1 [Harbormon] from your hand with the cost reduced by 3. If this effect played, you may place this card as the played Digimon's bottom digivolution card.",
      [
        { kind: "PlayWithoutCost", reduceCostBy: 3, bindResultAs: "playedDigimon" },
        { kind: "PlaceUnder", target: self, underFilter: { boundRef: "playedDigimon" }, position: "bottom" },
      ],
    ],
    [
      "Place all Digimon cards in 1 of your Digimon's digivolution cards under 1 of your Tamers. Then, you may play 1 Digimon card from your hand with the play cost reduced by 1 for each card this effect placed.",
      [
        { kind: "PlaceUnder", target: mine(), fromSelectedPermanentDigivolutionCards: true, trackCount: "placedCount" },
        { kind: "PlayWithoutCost", reduceCostByScaling: { per: 1, unit: "namedCount", countSource: "placedCount" } },
      ],
    ],
    [
      "The next time one of your Digimon digivolves from level 4 to level 5 this turn, reduce the memory cost of the digivolution by 2. At the end of the turn, delete the Digimon that digivolved with this effect.",
      [
        {
          kind: "CostModifier",
          amount: 2,
          target: mine({ levels: [4] }),
          into: { levels: [5] },
          once: true,
          consumeBindAs: "digivolvedDigimon",
          onConsume: [{ kind: "Delete", target: { fromSelectionRef: "digivolvedDigimon" } }],
        },
      ],
    ],
    [
      "You may place 3 cards with [Harbor] in their traits from your trash under this Tamer in any order to digivolve it into a [Harbormon] in your hand for its digivolution cost as if this Tamer is a level 4 green Digimon.",
      [
        { kind: "PlaceUnder", target: { filter: harborTrait, count: 3 }, trackCount: "placedCount" },
        {
          kind: "Digivolve",
          into: harbormon,
          payCost: true,
          virtualBase: { level: 4, colors: ["Green"] },
          condition: { kind: "namedCountAtLeast", count: 3 },
        },
      ],
    ],
  ])("%s", async (effectText, actions) => {
    expect(await readActions(`[Main] ${effectText}`)).toMatchObject(actions);
  });
});

describe("reading the last wordings about events", () => {
  const watch = (event: string, actions: object[], rest: object = {}) => ({
    kind: "SubTrigger",
    event,
    actions,
    ...rest,
  });
  it.each<[string, object[]]>([
    [
      "When any of your [Harbormon] would be deleted, by suspending this Tamer, place 1 of those Digimon as the bottom security card.",
      [
        {
          kind: "Replacement",
          event: "wouldBeDeleted",
          actions: [{ op: "placeAsSecurity", source: { sourceRef: "triggerSubject" }, toTop: false }],
        },
      ],
    ],
    [
      "When this Digimon would be deleted or returned to your hand or deck, you may trash 1 level 4 card in this Digimon's digivolution cards to prevent it from leaving play.",
      [{ kind: "Replacement", mode: "prevent", leaveDestinations: ["trash", "hand", "deck"], cost: { kind: "trash" } }],
    ],
    [
      "If an opponent's effect would delete this Digimon or return it to its owner's hand or deck, you may prevent it from leaving play by trashing a level 4 Digimon card in this card's digivolution cards.",
      [{ kind: "Replacement", mode: "prevent", leaveCause: "byOpponentEffect", cost: { kind: "trash" } }],
    ],
    [
      "When this Digimon would leave the battle area, delete all of your [Harbormon] and [Pilotmon]. If this effect deletes, <Draw 1>.",
      [
        {
          kind: "Replacement",
          event: "wouldLeavePlay",
          actions: [
            { target: { filter: { nameOrTrait: [{ tokens: ["Harbormon", "Pilotmon"] }] }, count: "all" } },
            draw(1, { condition: { kind: "ifThisEffectActed" } }),
          ],
        },
      ],
    ],
    [
      "When your Digimon are played or digivolve, if any of them have [Harbormon] in their texts, by suspending this Tamer, reveal the top 3 cards of your deck. Place all [Harbormon] among them as any of those Digimon's bottom digivolution cards. Trash the rest.",
      ["whenPlayed", "whenOneOfYoursDigivolves"].map((event) =>
        watch(event, [
          { kind: "RevealAdd", add: [{ to: "placeUnder", underFilter: { isTriggerSource: true } }], rest: "trash" },
        ]),
      ),
    ],
    [
      "When you play a Digimon from digivolution cards, you may delete 1 of your opponent's Digimon of the same level.",
      [
        watch("whenPlayed", [
          { kind: "SelectBind", target: { sourceRef: "triggerSubject" } },
          { kind: "Delete", target: theirs(chosen("chosenDigimon", "level", "eq")), optional: true },
        ]),
      ],
    ],
    [
      "When cards are placed face up in your security stack, if any of them have the [Harbor] trait, by suspending this Tamer, <Draw 1>.",
      [
        watch("whenAddSecurity", [draw(1)], {
          fireCondition: {
            conditions: [
              { kind: "triggerSecurityIsYours" },
              { kind: "triggerAddedSecurityHasTrait", filter: harborTrait },
            ],
          },
        }),
      ],
    ],
    [
      "When an opponent plays a Digimon, by revealing 1 card of the same level in your hand, place that card on top of your security stack face down.",
      [
        watch("whenPlayed", [
          { op: "placeAsSecurity", source: "revealed", cost: { target: { filter: { levelEqTriggerSource: true } } } },
        ]),
      ],
    ],
  ])("%s", async (effectText, actions) => {
    expect(await readActions(`[All Turns] ${effectText}`)).toMatchObject(actions);
  });
});

describe("refusing close wordings that would change the effect", () => {
  it.each([
    "Gain 1 memory. This effect can't increase the number of cards in your security stack to 5 or more.",
    "Reveal 1 card in your hand. If it's red, place it at the bottom of your security stack face down. If it's not, trash it.",
    "Delete 3 of your opponent's Digimon. For each security card this effect trashed, reduce the number of Digimon deleted by 1.",
    "Declare 1 card category. Then, reveal the top card of your deck. If that card is of the declared category, this Digimon isn't affected by the effects of that card category for the turn. Return the revealed card to the top or the bottom of your deck.",
    "Declare 2 card categories. Then, reveal the top card of your opponent's deck. If that card is of the declared category, this Digimon isn't affected by the effects of that card category for the turn. Return the revealed card to the top or the bottom of your opponent's deck.",
    "Place all cards in 1 of your Digimon's digivolution cards under 1 of your Tamers.",
    "Delete 2 of your opponent's Digimon. If a Digimon with 5000 DP or more is deleted by this effect, <Draw 2>.",
    "Reveal the top 4 cards of your deck. You may play 1 play cost 3 or lower [Harbor] trait card among them without paying the cost. For each of this Digimon's face-down digivolution cards, add 2 to this effect's play cost maximum. Trash the rest.",
    "You may play 1 Digimon card from your hand with the play cost reduced by 1 for each card this effect placed.",
    "You may place 3 cards with [Harbor] in their traits from your trash under this Tamer in any order to digivolve it into a [Harbormon] in your hand for its digivolution cost as if this Tamer is a level 4 red and blue Digimon.",
    "You may play 1 Digimon card from your hand with the cost reduced by 2. Place this card as the deleted Digimon's bottom digivolution card.",
  ])("%s", async (effectText) => {
    expect(await readActions(`[On Play] ${effectText}`)).toBeUndefined();
  });

  it("gives up quickly on a long list of colors and names", async () => {
    const effectText = `[On Play] Reveal the top 5 cards of your deck. Add 1 card that is either red with ${"[Harbormon] or ".repeat(60)}among them to your hand.`;
    const start = performance.now();
    expect(await readActions(effectText)).toBeUndefined();
    expect(performance.now() - start).toBeLessThan(2000);
  });
});
