import { beforeAll, describe, expect, it, vi } from "vitest";
import type { SuggestCustomScriptRequest } from "@aegis/shared/customCards/CustomScriptSuggestionContracts";
import { grantableKeywords } from "#api/customCards/suggestion/grantableKeywords";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";
import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
import { suggestScript } from "#api/customCards/suggestion/suggestScript";

vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

let index: SuggestionIndex;

beforeAll(async () => {
  index = await getSuggestionIndex();
});

async function readEffects(request: SuggestCustomScriptRequest): Promise<unknown[] | undefined> {
  const { isComplete, script } = await suggestScript({ index, request });
  return isComplete && script !== null ? (JSON.parse(script) as ScriptPiece).effects : undefined;
}

async function readRules(effectText: string): Promise<unknown> {
  const effects = await readEffects({ effectText });
  return JSON.parse(JSON.stringify(effects ?? null, (key, value: unknown) => (key === "raw" ? undefined : value)));
}

const harbor = { nameOrTrait: [{ match: "trait", tokens: ["Harbor"] }] };
const self = { filter: { isSelfRef: true }, count: 1, isSelf: true };
const ownDigimon = { controller: "mine", kind: ["Digimon"] };
const opponentDigimon = { controller: "opponent", kind: ["Digimon"] };
const ownTamers = { controller: "mine", kind: ["Tamer"] };
const draw = { kind: "Draw", controller: "mine", amount: 1 };
const gain = { kind: "GainMemory", amount: 1 };

describe("reading casual wordings as the printed ones", () => {
  it.each([
    ["One of your Digimon gains Rush for the turn.", "1 of your Digimon gains <Rush> for the turn."],
    ["This Digimon gains Blitz for the turn.", "This Digimon gains <Blitz> for the turn."],
    ["Give this Digimon <Rush> for the turn.", "This Digimon gains <Rush> for the turn."],
    ["Delete an opponent's Digimon.", "Delete 1 of your opponent's Digimon."],
    ["This Digimon gets +2000 DP this turn.", "This Digimon gets +2000 DP for the turn."],
    [
      "Choose 1 of your opponent's Digimon. It gets -3000 DP for the turn.",
      "1 of your opponent's Digimon gets -3000 DP for the turn.",
    ],
    ["You may suspend this Digimon. If you do, draw 2 cards.", "By suspending this Digimon, <Draw 2>."],
    ["Discard 1 card.", "Trash 1 card in your hand."],
    ["Your opponent discards 2 cards.", "Your opponent trashes 2 cards in their hand."],
    [
      "Search the top 5 cards of your deck for 1 [Harbor] trait card and add it to your hand. Return the rest to the bottom of the deck.",
      "Reveal the top 5 cards of your deck. Add 1 [Harbor] trait card among them to the hand. Return the rest to the bottom of the deck.",
    ],
  ])("%s", async (casual, printed) => {
    const rules = await readRules(`[On Play] ${printed}`);
    expect(rules).toMatchObject([{ trigger: "OnPlay" }]);
    expect(await readRules(`[On Play] ${casual}`)).toEqual(rules);
  });
});

describe("reading printed effects that no official card words the same way", () => {
  it.each<[string, object[]]>([
    [
      "This Digimon gets +4000 DP and 1 of your opponent's Digimon gets -4000 DP until the end of their turn.",
      [
        { kind: "ModifyDP", amount: 4000, target: self, duration: "untilOpponentTurnEnd" },
        { kind: "ModifyDP", amount: -4000, target: { filter: opponentDigimon }, duration: "untilOpponentTurnEnd" },
      ],
    ],
    [
      "All of your Digimon with the [Harbor] trait get +2000 DP and gain <Blocker> until the end of your opponent's turn.",
      [
        { kind: "ModifyDP", target: { filter: { ...ownDigimon, ...harbor }, count: "all" }, playerWide: true },
        { kind: "GainKeyword", keyword: { keyword: "Blocker" }, target: { count: "all" }, playerWide: true },
      ],
    ],
    [
      "Until your opponent's turn ends, 1 of their Digimon can't attack or block.",
      [{ kind: "Restrict", restriction: "attackOrBlock", target: { filter: opponentDigimon, count: 1 } }],
    ],
    [
      "None of your opponent's Digimon can block this turn.",
      [{ kind: "Restrict", restriction: "block", target: { count: "all" }, whileMatchesTargetFilter: true }],
    ],
    [
      "Suspend 1 of your opponent's Digimon. It can't unsuspend during your opponent's next unsuspend phase.",
      [{ kind: "Suspend" }, { kind: "Restrict", target: { sameTarget: true } }],
    ],
    ["Gain 1 memory for each of your Tamers.", [{ ...gain, scaling: { per: 1, unit: "cards", filter: ownTamers } }]],
    [
      "Trash your hand. Then, draw 3 cards.",
      [
        { kind: "Trash", target: { count: "all" } },
        { ...draw, amount: 3 },
      ],
    ],
    ["Both players draw 1 card.", [{ ...draw, controller: "both" }]],
    ["Place the top card of your deck on top of your security stack.", [{ kind: "Recover", amount: 1 }]],
    ["Set your memory to 3.", [{ kind: "SetMemory", value: 3 }]],
    [
      "Add your bottom security card to your hand. Then, <Recovery +1 (Deck)>.",
      [{ kind: "SecurityManipulation", op: "toHand", toTop: false }, { kind: "Recover" }],
    ],
    [
      "Place 1 of your opponent's Digimon at the bottom of their security stack.",
      [{ kind: "SecurityManipulation", op: "placeAsSecurity", controller: "opponent", toTop: false }],
    ],
    [
      "<De-Digivolve 1> all of your opponent's Digimon.",
      [{ kind: "DeDigivolve", amount: 1, target: { filter: opponentDigimon, count: "all" } }],
    ],
    [
      "This Digimon may digivolve into a level 6 Digimon card in the hand for a digivolution cost of 3.",
      [{ kind: "Digivolve", target: self, into: { levels: [6] }, costOverride: 3, optional: true }],
    ],
    [
      "You may play 1 [Harbormon] from under one of your Tamers without paying the cost.",
      [{ kind: "PlayWithoutCost", from: ["underTamers"], payCost: false, optional: true }],
    ],
    [
      "If you have a Digimon and a Tamer, gain 1 memory.",
      [{ ...gain, condition: { kind: "allOf", conditions: [{ filter: ownDigimon }, { filter: ownTamers }] } }],
    ],
    [
      "If your opponent has more Digimon than you, draw 1 card.",
      [{ ...draw, condition: { kind: "boardCountCompare", left: "mine", op: "lt", right: "opponent" } }],
    ],
    [
      "If you have less security cards than your opponent, <Recovery +1 (Deck)>.",
      [{ kind: "Recover", condition: { kind: "securityCompare", op: "lt" } }],
    ],
    [
      "If this Digimon was played by an effect, <Draw 1>.",
      [{ ...draw, condition: { kind: "triggerEnteredByEffect" } }],
    ],
    [
      "By placing 1 of your other Digimon as this Digimon's bottom digivolution card, <Draw 1>.",
      [{ ...draw, cost: { kind: "place", targetIsPermanent: true, host: "self", position: "bottom" }, optional: true }],
    ],
    [
      "By suspending this Tamer and trashing 1 card in your hand, <Draw 1>.",
      [{ ...draw, cost: { kind: "compound", costs: [{ kind: "suspend" }, { kind: "trash" }] } }],
    ],
    [
      "Activate 1 of the effects below: ・<Draw 1>. ・Gain 1 memory.",
      [{ kind: "Modal", choose: 1, options: [[draw], [gain]] }],
    ],
    [
      "If there are no cards in their security stack, gain 1 memory.",
      [{ ...gain, condition: { kind: "zoneCount", seat: "opponent", zone: "security", op: "lte", value: 0 } }],
    ],
    [
      "If you have 3 or fewer cards in your hand, <Draw 1> and gain 1 memory.",
      [{ kind: "ConditionalBranch", condition: { kind: "zoneCount", zone: "hand", value: 3 }, ifTrue: [draw, gain] }],
    ],
    [
      "By trashing 1 card in your hand, this Digimon gets +2000 DP for the turn and this Digimon may attack a player.",
      [{ kind: "CostGatedBlock", actions: [{ kind: "ModifyDP" }, { kind: "Attack", optional: true }] }],
    ],
    [
      "Delete 1 of your opponent's level 4 or lower Digimon. If this effect deleted, gain 1 memory.",
      [{ kind: "Delete" }, { ...gain, condition: { kind: "ifThisEffectActed" } }],
    ],
  ])("%s", async (body, actions) => {
    expect(await readEffects({ effectText: `[On Play] ${body}` })).toMatchObject([{ trigger: "OnPlay", actions }]);
  });

  it.each<[string, object]>([
    [
      "[Your Turn] When one of your Digimon with the [Harbor] trait attacks, by suspending this Tamer, that Digimon gets +2000 DP for the turn.",
      {
        event: "whenAttacking",
        sourceFilter: { ...ownDigimon, ...harbor },
        actions: [
          { kind: "ModifyDP", target: { sourceRef: "triggerSubject" }, cost: { kind: "suspend", target: self } },
        ],
      },
    ],
    [
      "[All Turns] When any of your Digimon are played by an effect, <Draw 1>.",
      { event: "whenPlayed", sourceFilter: { ...ownDigimon, byEffect: true }, actions: [draw] },
    ],
    [
      "[All Turns] When a digivolution card is trashed from under this Digimon, <Draw 1>.",
      { event: "whenDigivolutionTrashed", sourceFilter: { isSelfRef: true }, actions: [draw] },
    ],
    [
      "[Your Turn] When this Digimon attacks a player, <Draw 1>.",
      { event: "whenAttacking", fireCondition: { kind: "attackTargetsPlayer" }, actions: [draw] },
    ],
    [
      "[Your Turn] When you would play a [Harbor] trait Digimon card, by suspending this Tamer, reduce the cost by 2.",
      {
        event: "wouldBePlayed",
        actions: [{ kind: "Replacement", event: "wouldBePlayed", mode: "reduceCost", amount: 2 }],
      },
    ],
    [
      "[Your Turn] When this Digimon would digivolve into a [Harbor] trait Digimon card, reduce the cost by 1.",
      {
        event: "wouldDigivolve",
        into: harbor,
        actions: [{ kind: "Replacement", event: "wouldDigivolve", mode: "reduceCost", amount: 1 }],
      },
    ],
    [
      "[All Turns] When this Digimon would be deleted, you may trash 1 card in your hand to prevent that deletion.",
      { event: "wouldBeDeleted", mode: "prevent", optional: true, target: self, cost: { kind: "trash" } },
    ],
    [
      "[All Turns] When any of your [Harbor] trait Digimon would leave the battle area by your opponent's effects, by suspending this Tamer, they don't leave.",
      { event: "wouldLeavePlay", leaveCause: "byOpponentEffect", affectsAll: true, target: { count: "all" } },
    ],
    [
      "[Opponent's Turn] While you have 3 or fewer security cards, all of your Digimon gain <Blocker>.",
      {
        kind: "Aura",
        target: { filter: ownDigimon, count: "all" },
        while: { kind: "zoneCount", seat: "mine", zone: "security", op: "lte", value: 3 },
      },
    ],
    [
      "[Your Turn] This Digimon gets +1000 DP for each color your Tamers have.",
      { kind: "ModifyDP", scaling: { per: 1, unit: "colors", filter: ownTamers }, duration: "permanent" },
    ],
    [
      "[Your Turn] When this Digimon attacks, if it has the [Harbor] trait, it gets +2000 DP for the turn.",
      {
        event: "whenAttacking",
        actions: [{ kind: "ModifyDP", target: self, condition: { kind: "selfHasTrait", filter: harbor } }],
      },
    ],
    [
      "[Your Turn] When you play a Tamer, suspend that Tamer.",
      { event: "whenPlayed", actions: [{ kind: "Suspend", target: { filter: {}, sourceRef: "triggerSubject" } }] },
    ],
    [
      "[All Turns] Your opponent can't play Digimon by effects.",
      { kind: "RestrictPlay", seat: "opponent", byEffectOnly: true },
    ],
  ])("%s", async (effectText, action) => {
    expect(await readEffects({ effectText })).toMatchObject([{ actions: [action] }]);
  });

  it("ties a played Digimon to the sentence after it", async () => {
    const effectText =
      "[On Play] You may play 1 level 3 Digimon card from your trash without paying the cost. It gains <Rush> for the turn.";
    expect(await readEffects({ effectText })).toMatchObject([
      {
        actions: [
          { kind: "PlayWithoutCost", bindResultAs: "playedDigimon" },
          { kind: "GainKeyword", target: { filter: { boundRef: "playedDigimon" } } },
        ],
      },
    ]);
  });

  it("reads a Delay label in front of an effect", async () => {
    expect(await readEffects({ optionEffectText: "[Main] <Delay> ・Gain 2 memory." })).toMatchObject([
      { trigger: "Main", keywords: [{ keyword: "Delay" }], actions: [{ kind: "GainMemory", amount: 2 }] },
    ]);
  });
});

describe("granting a keyword", () => {
  it.each(grantableKeywords)("reads %s as the keyword the engine knows", async (keyword) => {
    expect(
      await readEffects({ effectText: `[On Play] 1 of your Digimon gains <${keyword}> for the turn.` }),
    ).toMatchObject([{ actions: [{ kind: "GainKeyword", keyword: { keyword }, target: { filter: ownDigimon } }] }]);
  });

  it.each(["Delay", "Draw 1", "Decoy", "Partition"])("leaves %s to the author", async (keyword) => {
    const effectText = `[On Play] 1 of your Digimon gains <${keyword}> for the turn.`;
    expect(await readEffects({ effectText })).toBeUndefined();
  });
});

describe("leaving a sentence to its author when its rule is unclear", () => {
  it.each([
    "[On Play] This Digimon gets +3000 DP.",
    "[On Play] This Digimon gets +3000 DP. Then, gain 1 memory.",
    "[On Play] This Digimon gets +3000 DP and <Draw 1>.",
    "[On Play] 1 of your Digimon gains <Rush>.",
    "[On Play] Your opponent can't use Option cards with the letter A.",
    "[On Play] Take an extra turn after this one.",
    "[On Play] Delete 1 of your opponent's Digimon if it's raining.",
    "[On Play] Search your deck for 1 Digimon card and add it to your hand.",
    "[On Play] Shuffle your trash into your deck.",
    "[On Play] Swap the DP of 2 Digimon.",
    "[On Play] Place this card in the battle area.",
    "[On Play] By trashing 1 card in your hand, <Draw 2>. Then, gain 1 memory.",
    "[On Play] Gain 1 memory. If you do, <Draw 1>.",
    "[Your Turn] Your opponent plays with their hand revealed.",
    "[All Turns] This Digimon's level is treated as 6.",
    "[On Play] Suspend 1 of your opponent's Digimon. If it has no digivolution cards, delete it.",
    "[On Play] 1 of your opponent's Digimon gets -1000 DP for the turn for each of its digivolution cards.",
    "[On Play] Your opponent's Digimon gets -3000 DP for the turn.",
    "[On Play] Trash any 2 digivolution cards from all of your opponent's Digimon.",
    "[On Play] If there are no security cards, gain 1 memory.",
    "[On Play] If you have a Digimon and Tamer, gain 1 memory.",
    "[On Play] If you have a Tamer and your opponent has no Digimon or you have 3 or fewer security cards, gain 1 memory.",
    "[Your Turn] When this Digimon is blocked, delete that Digimon.",
    "[Your Turn] When one of your Digimon attacks, if it has the [Harbor] trait, it gets +2000 DP for the turn.",
    "[Your Turn] By trashing 1 card in your hand, this Digimon gets +2000 DP.",
    "[Your Turn] While you have a Tamer, this Digimon gets +1000 DP and all of your opponent's Digimon get -1000 DP.",
    "[All Turns] When one of your Digimon would be deleted, by trashing 1 of its digivolution cards, it isn't deleted.",
    "[All Turns] When this Digimon would leave the battle area, by trashing 1 card in your hand, prevent that deletion.",
    "[On Deletion] If a card with the [Harbor] trait is in this Digimon's digivolution cards, <Draw 1>.",
    "[On Deletion] If this Digimon has 1 or more digivolution cards, <Draw 1>.",
    "[On Deletion] If this Digimon has 1000 DP or more, <Draw 1>.",
    "[On Deletion] If this Digimon is unsuspended, <Draw 1>.",
    "[On Deletion] Gain 1 memory for each digivolution card this Digimon has.",
    "[On Deletion] You may play 1 level 3 Digimon card from this Digimon's digivolution cards without paying the cost.",
  ])("%s", async (effectText) => {
    expect(await readEffects({ effectText })).toBeUndefined();
  });

  it("gives up quickly on a long list of limits it does not know", async () => {
    const effectText = `[All Turns] This Digimon ${Array<string>(28).fill("can't a").join(" and ")} 5.`;
    const start = performance.now();
    expect(await readEffects({ effectText })).toBeUndefined();
    expect(performance.now() - start).toBeLessThan(2000);
  });
});
