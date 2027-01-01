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

async function readEffects(effectText: string): Promise<unknown[] | undefined> {
  const { isComplete, script } = await suggestScript({ index, request: { effectText } });
  return isComplete && script !== null ? (JSON.parse(script) as ScriptPiece).effects : undefined;
}

const harbor = { nameOrTrait: [{ match: "trait", tokens: ["Harbor"] }] };
const harborNamed = { nameOrTrait: [{ match: "name", tokens: ["Harbor"] }] };
const self = { filter: { isSelfRef: true }, count: 1, isSelf: true };
const ownDigimon = { controller: "mine", kind: ["Digimon"] };
const opponentDigimon = { controller: "opponent", kind: ["Digimon"] };
const levelThree = { controller: "mine", kind: ["Digimon"], levels: [3] };
const hasTamer = { kind: "youHave", filter: { controller: "mine", kind: ["Tamer"] } };
const draw = { kind: "Draw", controller: "mine", amount: 1 };
const gain = { kind: "GainMemory", amount: 1 };
const trash = { kind: "trash", target: { filter: { controller: "mine", zone: "hand" }, count: 1 } };
const suspendSelf = { kind: "suspend", target: self };
const untilTheirEnd = { duration: "untilOpponentTurnEnd" };
const level = (value: number) => ({ kind: ["Digimon"], levels: [value] });

describe("reading what an [On Play] effect plays, digivolves or uses", () => {
  it.each<[string, object[]]>([
    [
      "If you have a Tamer, by trashing 1 card in your hand, <Draw 1>. Then, gain 1 memory.",
      [{ kind: "CostGatedBlock", cost: trash, condition: hasTamer, actions: [draw, gain] }],
    ],
    [
      "You may use 1 Option card with the [Harbor] trait from your hand without paying the cost. If you used a card with this effect, <Draw 1>.",
      [
        { kind: "UseOptionWithoutCost", filter: harbor, from: ["hand"], optional: true },
        { ...draw, condition: { kind: "ifThisEffectUsed" } },
      ],
    ],
    [
      "You may play up to 2 level 3 Digimon cards with different names from your trash without paying the costs.",
      [{ kind: "PlayWithoutCost", target: { filter: levelThree, count: 2, upTo: true, distinctNames: true } }],
    ],
    [
      "You may play up to 2 level 3 Digimon cards with different levels from your trash without paying the costs.",
      [{ kind: "PlayWithoutCost", target: { count: 2, upTo: true, distinctLevels: true } }],
    ],
    [
      "You may play 2 level 3 Digimon cards with different colors from your hand without paying the costs.",
      [{ kind: "PlayWithoutCost", target: { filter: { ...levelThree, differentColors: true }, count: 2 } }],
    ],
    [
      "You may play 2 level 3 Digimon cards or 1 level 5 Digimon card from your trash without paying the costs.",
      [
        {
          kind: "Modal",
          choose: 1,
          optional: true,
          options: [
            [{ kind: "PlayWithoutCost", target: { filter: levelThree, count: 2 }, from: ["trash"] }],
            [{ kind: "PlayWithoutCost", target: { filter: level(5), count: 1 }, from: ["trash"] }],
          ],
        },
      ],
    ],
    [
      "You may play 1 card in your hand with [Harbor] in its name with the play cost reduced by 3.",
      [{ kind: "PlayWithoutCost", target: { filter: harborNamed }, from: ["hand"], payCost: true, reduceCostBy: 3 }],
    ],
    [
      "You may play 1 [Harbor] trait Digimon card from your hand without paying the cost. It can't digivolve.",
      [
        { kind: "PlayWithoutCost", bindResultAs: "playedDigimon" },
        { kind: "Restrict", target: { filter: { boundRef: "playedDigimon" } }, restriction: "digivolve" },
      ],
    ],
    [
      "You may play 1 red Digimon card from your hand without paying the cost. Then, delete 1 of your opponent's Digimon with DP less than or equal to the played Digimon's DP.",
      [
        { kind: "PlayWithoutCost", bindResultAs: "playedDigimon" },
        { kind: "Delete", target: { filter: { ...opponentDigimon, dp: { op: "lte", valueFrom: "playedDigimon" } } } },
      ],
    ],
    [
      "You may play 1 of this Digimon's link cards without paying the cost.",
      [{ kind: "PlayWithoutCost", target: { filter: { hostFilter: { isSelfRef: true } } }, from: ["linked"] }],
    ],
    [
      "This Digimon and 1 of your [Harbormon] may DNA digivolve into a [Lanternmon] in your hand.",
      [
        {
          kind: "DnaDigivolve",
          materials: [{ filter: { isSelfRef: true } }, { filter: { ...ownDigimon, excludeSelf: true } }],
          into: { nameOrTrait: [{ tokens: ["Lanternmon"], match: "nameExact" }], zone: "hand" },
        },
      ],
    ],
    [
      "1 of your Digimon and 1 Digimon card in your trash may DNA digivolve into a level 6 Digimon card in your hand.",
      [
        {
          kind: "DnaDigivolve",
          materials: { filter: ownDigimon, count: 1 },
          looseMaterials: { filter: ownDigimon, count: 1, from: ["trash"] },
          into: level(6),
        },
      ],
    ],
    [
      "Activate 1 [On Play] effect of a face-up [Harbor] trait Digimon card in your security stack as an effect of this Digimon.",
      [
        {
          kind: "ActivateForeignEffect",
          zone: "security",
          fromTriggers: ["OnPlay"],
          filter: { ...ownDigimon, ...harbor, faceUp: true },
          asEffectOf: "this Digimon",
        },
      ],
    ],
    [
      "You may activate 1 [On Play] or [When Digivolving] effect of 1 of your [Harbor] trait Digimon.",
      [{ kind: "ActivateForeignEffect", zone: "battleArea", fromTriggers: ["OnPlay", "WhenDigivolving"] }],
    ],
    [
      "By trashing 1 card in your hand, for the turn, when this Digimon would digivolve, reduce the digivolution cost by 2.",
      [
        {
          kind: "CostModifier",
          mode: "reduce",
          costType: "digivolve",
          amount: 2,
          target: self,
          duration: "forTheTurn",
          cost: trash,
        },
      ],
    ],
    ["At the end of the turn, delete this Digimon.", [{ kind: "Delete", target: self, at: "endOfTurn" }]],
  ])("%s", async (body, actions) => {
    expect(await readEffects(`[On Play] ${body}`)).toMatchObject([{ trigger: "OnPlay", actions }]);
  });
});

describe("reading play bans, Tokens and guards against <De-Digivolve>", () => {
  it.each<[string, object[]]>([
    [
      "Your opponent can't play Digimon with 6000 DP or less until their turn ends.",
      [{ kind: "RestrictPlay", seat: "opponent", filter: { kind: ["Digimon"], dpAtMost: 6000 }, ...untilTheirEnd }],
    ],
    [
      "Until your opponent's turn ends, their effects can't play Digimon or Tamers from the trash.",
      [{ kind: "RestrictPlay", filter: { kind: ["Digimon", "Tamer"], zone: "trash" }, byEffectOnly: true }],
    ],
    [
      "Delete 1 of your opponent's Digimon without [Harbor] in its name.",
      [{ kind: "Delete", target: { filter: { ...opponentDigimon, excludeNames: ["Harbor"] }, count: 1 } }],
    ],
    [
      "Delete 1 of your opponent's Tokens.",
      [{ kind: "Delete", target: { filter: { controller: "opponent", isToken: true }, count: 1 } }],
    ],
    [
      "1 of your Tokens or [Harbor] trait Digimon gains <Rush> for the turn.",
      [{ kind: "GainKeyword", target: { filter: { or: [{ isToken: true }, { kind: ["Digimon"], ...harbor }] } } }],
    ],
    [
      "<De-Digivolve> effects can't affect 1 of your Digimon until your opponent's turn ends.",
      [{ kind: "Restrict", target: { filter: ownDigimon }, restriction: "cantBeDeDigivolved", ...untilTheirEnd }],
    ],
    [
      "Until your opponent's turn ends, their effects can't return 1 of your Digimon to hands or decks or affect it with <De-Digivolve> effects.",
      [
        { kind: "Restrict", target: { filter: ownDigimon }, restriction: "beReturned", byOpponentEffectsOnly: true },
        { kind: "Restrict", target: { sameTarget: true }, restriction: "cantBeDeDigivolved" },
      ],
    ],
    [
      'This Digimon and 1 of your [Harbor] trait Digimon gain "[On Deletion] Gain 1 memory." until your opponent\'s turn ends.',
      [
        { kind: "GainTriggeredEffect", target: self, gainedActions: [gain], ...untilTheirEnd },
        { kind: "GainTriggeredEffect", target: { filter: { ...harbor, excludeSelf: true }, count: 1 } },
      ],
    ],
  ])("%s", async (body, actions) => {
    expect(await readEffects(`[On Play] ${body}`)).toMatchObject([{ trigger: "OnPlay", actions }]);
  });
});

describe("reading the plays and digivolutions that an effect waits for", () => {
  it.each<[string, object]>([
    [
      "[Your Turn] When one of your Tamers is played, you may suspend this Digimon. If you did, gain 1 memory.",
      {
        trigger: "YourTurn",
        actions: [
          {
            event: "whenPlayed",
            actions: [{ ...gain, cost: { kind: "suspend", target: self }, optional: true, abortOnDecline: true }],
          },
        ],
      },
    ],
    [
      "[Your Turn] When your Digimon are played or digivolve, if any of them have the [Harbor] trait, by suspending this Tamer, gain 1 memory.",
      {
        actions: [
          { event: "whenPlayed", sourceFilter: { ...ownDigimon, ...harbor }, actions: [{ cost: suspendSelf }] },
          { event: "whenOneOfYoursDigivolves", sourceFilter: harbor, actions: [{ cost: suspendSelf }] },
        ],
      },
    ],
    [
      "[Your Turn] When one of your [Harbor] trait Digimon would be played, you may reduce the play cost by 3. If you have a Tamer, you may reduce the play cost by 4 instead.",
      {
        actions: [
          {
            kind: "Replacement",
            event: "wouldBePlayed",
            mode: "reduceCost",
            optional: true,
            amountChoices: [{ amount: 3 }, { amount: 4, condition: hasTamer }],
          },
        ],
      },
    ],
    [
      "[Your Turn] When a card with [Harbor] in its name would be played, by deleting 1 of your Digimon, reduce the play cost by the play cost of the deleted Digimon.",
      {
        actions: [
          {
            event: "wouldBePlayed",
            actions: [{ dynamicFrom: "deletedDigimonPlayCost", cost: { kind: "deleteOwn" }, optional: true }],
          },
        ],
      },
    ],
    [
      "[Your Turn] When a card with [Harbor] in its name would be played or one of your Digimon would digivolve into such a card, by suspending this Digimon, reduce the play or digivolution cost by 1.",
      {
        actions: [
          { event: "wouldBePlayed", sourceFilter: harborNamed, actions: [{ amount: 1, cost: suspendSelf }] },
          { event: "wouldDigivolve", into: harborNamed, actions: [{ amount: 1, cost: suspendSelf }] },
        ],
      },
    ],
    [
      "[Your Turn] When this Digimon DNA digivolves into a blue Digimon card, gain 1 memory.",
      { actions: [{ event: "wouldDigivolve", mode: "gainMemoryOnDna", amount: 1, into: { colors: ["Blue"] } }] },
    ],
    [
      "[Your Turn] When one of your Digimon is suspended by an <Alliance> effect, this Digimon may digivolve into a yellow Digimon card in your hand with the cost reduced by 2.",
      {
        actions: [
          {
            event: "whenEffectSuspends",
            bySourceKeyword: "Alliance",
            actions: [{ kind: "Digivolve", target: self, reduceCost: 2 }],
          },
        ],
      },
    ],
    [
      "[All Turns] When an effect plays an opponent's Digimon, you may play 1 purple Digimon card with a level less than or equal to it from your trash without paying the cost.",
      {
        actions: [
          {
            event: "whenPlayed",
            sourceFilter: { ...opponentDigimon, byEffect: true },
            actions: [{ kind: "PlayWithoutCost", target: { filter: { levelLteTriggerSource: true } } }],
          },
        ],
      },
    ],
    [
      "[All Turns] When you play a 2-color black and yellow Digimon, by suspending this Tamer, <Draw 1>.",
      {
        actions: [
          { sourceFilter: { colorCount: 2, and: [{ colors: ["Black"] }, { colors: ["Yellow"] }] }, actions: [draw] },
        ],
      },
    ],
    [
      '[All Turns] While you have a Tamer, this Digimon gains "[On Deletion] Gain 1 memory."',
      { trigger: "OnDeletion", actions: [{ ...gain, condition: hasTamer }] },
    ],
    [
      "[On Deletion] You may use this card with the use cost reduced by 2.",
      {
        trigger: "OnDeletion",
        actions: [{ kind: "UseOptionWithoutCost", filter: { isSelfRef: true }, from: ["trash"], reduceCostBy: 2 }],
      },
    ],
  ])("%s", async (text, effect) => {
    expect(await readEffects(text)).toMatchObject([effect]);
  });
});

describe("refusing plays that the script cannot tell exactly", () => {
  it.each([
    "[On Play] You may play 2 level 3 Digimon cards with different names from your trash without paying the costs.",
    "[On Play] You may play up to 2 [Harbormon] or a [Lanternmon] from your trash without paying the costs.",
    "[On Play] You may play 1 card with [Harbor] from your hand without paying the cost.",
    "[On Play] You may play 1 Digimon card of the same level from your hand with the cost reduced by 3.",
    "[On Play] You may play 1 level 3 Digimon card from your hand without paying the cost. If you used a card with this effect, <Draw 1>.",
    "[On Play] You may use this card with the use cost reduced by 2.",
    "[On Play] Your opponent can't play Digimon.",
    "[On Play] Your opponent can't play Digimon with a play cost of 5 or less until their turn ends.",
    "[On Play] 1 of your opponent's Digimon can't digivolve.",
    "[On Play] If you have a Tamer, 1 of your Digimon gains <Rush> if you have a red Digimon, gain 1 memory.",
    "[Your Turn] When a card with [Harbor] in its name would be played, reduce the play cost by the play cost of the deleted Digimon.",
    "[Your Turn] When one of your [Harbor] trait Digimon would be played, by suspending this Tamer, reduce the play cost by 2 and <Draw 1>.",
    "[Your Turn] When one of your [Harbor] trait Digimon would be played, reduce the play cost by 3. If you have a Tamer, reduce the play cost by 4 instead.",
    '[All Turns] This Digimon gains "[On Deletion] Gain 1 memory" and <Blocker>.',
  ])("%s", async (text) => {
    expect(await readEffects(text)).toBeUndefined();
  });

  it("does not activate 'this Digimon's [On Play] effect' when the card has two of them", async () => {
    const activation = "[When Digivolving] You may activate this Digimon's [On Play] effect.";
    expect(await readEffects(`[On Play] <Draw 1>.\n${activation}`)).toHaveLength(2);
    expect(await readEffects(`[On Play] <Draw 1>.\n[On Play] Gain 1 memory.\n${activation}`)).toBeUndefined();
  });
});
