import { beforeAll, describe, expect, it, vi } from "vitest";
import type { SuggestCustomScriptRequest } from "@aegis/shared/customCards/CustomScriptSuggestionContracts";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";
import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
import { suggestScript } from "#api/customCards/suggestion/suggestScript";

vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

let index: SuggestionIndex;

beforeAll(async () => {
  index = await getSuggestionIndex();
});

async function readEffects(request: SuggestCustomScriptRequest): Promise<ScriptPiece["effects"] | undefined> {
  const { isComplete, script } = await suggestScript({ index, request });
  return isComplete && script !== null ? (JSON.parse(script) as ScriptPiece).effects : undefined;
}

async function readActions(effectText: string): Promise<unknown> {
  return (await readEffects({ effectText }))?.[0]?.actions;
}

const look = (match: string, ...tokens: string[]) => ({ nameOrTrait: [{ match, tokens }] });
const harbor = look("trait", "Harbor");
const self = { filter: { isSelfRef: true }, count: 1, isSelf: true };
const ownDigimon = { controller: "mine", kind: ["Digimon"] };
const opponentDigimon = { controller: "opponent", kind: ["Digimon"] };
const ownTamers = { controller: "mine", kind: ["Tamer"] };
const draw = { kind: "Draw", controller: "mine", amount: 1 };
const gain = { kind: "GainMemory", amount: 1 };
const hasTamer = { kind: "youHave", filter: ownTamers };
const suspendSelf = { kind: "suspend", target: self };
const blocker = { keyword: { keyword: "Blocker" } };
const boost = { kind: "ModifyDP", amount: 1000, target: self };
const reduction = { kind: "Replacement", event: "wouldDigivolve", mode: "reduceCost", amount: 1 };
const wouldDigivolve = { kind: "Replacement", event: "wouldDigivolve" };
const wouldLeave = { kind: "Replacement", event: "wouldLeavePlay" };

describe("reading the events that an effect watches for", () => {
  it.each<[string, object]>([
    [
      "[Your Turn] When this Digimon deletes an opponent's Digimon, gain 1 memory.",
      {
        event: "onDeletionOf",
        sourceFilter: opponentDigimon,
        fireCondition: {
          kind: "allOf",
          conditions: [{ kind: "triggerDeletedIsOpponent" }, { kind: "triggerDeleterIsSelf" }],
        },
        actions: [gain],
      },
    ],
    [
      "[All Turns] When an opponent's Digimon is deleted in battle or by having 0 DP, gain 1 memory.",
      {
        event: "onDeletionOf",
        fireCondition: {
          kind: "anyOf",
          conditions: [{ kind: "triggerRemovalCause", removalCause: "byBattle" }, { kind: "triggerDeletedByDpZero" }],
        },
        actions: [gain],
      },
    ],
    [
      "[Your Turn] When one of your Digimon activates <Digi-Burst>, <Draw 1>.",
      { event: "onDigiBurstCardDiscarded", sourceFilter: ownDigimon, actions: [draw] },
    ],
    [
      "[Your Turn] When an effect places the top card of one of your Digimon in a Digimon's digivolution cards, gain 1 memory.",
      {
        event: "onAddDigivolutionCards",
        sourceFilter: { ...ownDigimon, byEffect: true },
        requirePlacedOwnTopAtStackBottom: true,
        actions: [gain],
      },
    ],
    [
      "[Your Turn] When an opponent's Digimon is deleted, by trashing 1 card of the same level in your hand, <Draw 1>.",
      {
        event: "onDeletionOf",
        actions: [
          {
            ...draw,
            cost: { kind: "trash", target: { filter: { zone: "hand", levelEqTriggerSource: true }, count: 1 } },
          },
        ],
      },
    ],
    [
      "[Opponent's Turn] When an effect adds cards to your opponent's hand, your opponent trashes cards in their hand equal to the number of cards added to their hand by the effect.",
      {
        event: "whenEffectAddsToOpponentHand",
        actions: [{ kind: "HandManipulation", op: "trashVariable", controller: "opponent", chooser: "opponent" }],
      },
    ],
    [
      "[Your Turn] When your Digimon are played, if any of them have the [Harbor] or [Reef] trait, by suspending this Tamer, activate 1 of those Digimon's [Main] effects. If this activated any effect, gain 1 memory.",
      {
        event: "whenPlayed",
        sourceFilter: { ...ownDigimon, ...look("trait", "Harbor", "Reef") },
        actions: [
          {
            kind: "ReactivateEffect",
            fromTrigger: "Main",
            count: 1,
            targetSource: "triggerSubject",
            cost: suspendSelf,
          },
          { ...gain, condition: { kind: "ifThisEffectActed" } },
        ],
      },
    ],
  ])("%s", async (effectText, watcher) => {
    expect(await readActions(effectText)).toMatchObject([{ kind: "SubTrigger", ...watcher }]);
  });

  it.each<[string, object]>([
    [
      "When this Tamer digivolves into a red Digimon,",
      { sourceFilter: { isSelfRef: true }, into: { colors: ["Red"] } },
    ],
    ["When one of your Digimon digivolves,", { sourceFilter: ownDigimon }],
  ])("lowers the cost before it is paid: %s", async (lead, watcher) => {
    expect(await readActions(`[Your Turn] ${lead} reduce the digivolution cost by 1.`)).toMatchObject([
      { ...wouldDigivolve, ...watcher, actions: [reduction] },
    ]);
  });

  it("places a card from under a Tamer as the cost of a cheaper digivolution", async () => {
    const effectText =
      "[Your Turn] When one of your Digimon would digivolve, by placing 1 card from under one of your Tamers under that Digimon as one of its digivolution cards, reduce the digivolution cost by 1.";
    expect(await readActions(effectText)).toMatchObject([
      { ...wouldDigivolve, actions: [{ ...reduction, cost: { kind: "place", host: "triggerSource" } }] },
    ]);
  });

  it.each([
    "When one of your Digimon would digivolve into a Digimon card with [Harbor] in its name in your hand, by suspending this Tamer, reduce the digivolution cost by 1.",
    "When digivolving one of your Digimon into a Digimon card in your hand with [Harbor] in its name, you may suspend this Tamer to reduce the memory cost of the digivolution by 1.",
  ])("watches during the main phase only: %s", async (sentence) => {
    expect(await readEffects({ effectText: `[Main] ${sentence}` })).toMatchObject([
      {
        trigger: "YourTurn",
        condition: { kind: "phaseIs", phase: "Main" },
        actions: [
          {
            ...wouldDigivolve,
            into: { zone: "hand", ...look("name", "Harbor") },
            actions: [{ ...reduction, cost: suspendSelf }],
          },
        ],
      },
    ]);
  });
});

describe("reading what happens instead of leaving the battle area", () => {
  it.each<[string, object]>([
    [
      "[All Turns] When another of your Digimon with the [Harbor] trait would leave the battle area, by placing this Digimon as its bottom digivolution card, it doesn't leave.",
      {
        mode: "prevent",
        sourceFilter: { ...harbor, excludeSelf: true },
        cost: { kind: "place", target: self, host: "triggerSource", targetIsPermanent: true, shedOwnCards: true },
      },
    ],
    [
      "[Breeding] [All Turns] When any of your Digimon with [Harbor] in their names would leave the battle area, by moving this Digimon to the battle area, they don't leave.",
      { mode: "prevent", affectsAll: true, actions: [{ kind: "MovePermanent", direction: "toBattle" }] },
    ],
    [
      "[All Turns] When any of your [Harbor] trait Digimon would leave the battle area other than in battle, you may place those Digimon face-up at the bottom of your security stack.",
      {
        leaveCause: "otherThanBattle",
        affectsAll: true,
        target: { filter: harbor, count: "all" },
        actions: [
          {
            kind: "SecurityManipulation",
            op: "placeAsSecurity",
            source: { filter: { ...harbor, useTriggerSource: true }, count: "all" },
            toTop: false,
            faceUp: true,
            optional: true,
          },
        ],
      },
    ],
    [
      "[All Turns] When this Digimon would leave the battle area, by trashing its bottom 2 face-down or [Harbor] trait digivolution cards, it doesn't leave.",
      {
        mode: "prevent",
        cost: {
          kind: "trash",
          target: { filter: { withinBottomN: 2, faceDownOrTrait: { tokens: ["Harbor"], match: "trait" } }, count: 2 },
        },
      },
    ],
    [
      "[All Turns] When this Digimon would leave the battle area, from this Digimon's digivolution cards, return 1 Digimon card to the hand and place 1 [Harbormon] on top of your security stack.",
      {
        actions: [
          { kind: "Return", target: { filter: { zone: "digivolutionCards" }, count: 1 }, to: "hand" },
          {
            kind: "SecurityManipulation",
            op: "addTop",
            source: { filter: { zone: "digivolutionCards", ...look("nameExact", "Harbormon") }, count: 1 },
          },
        ],
      },
    ],
    [
      "[All Turns] When this Digimon would leave the battle area, by playing 1 [Harbormon] from this Digimon's digivolution cards or from your trash, place this Digimon as that Digimon's bottom digivolution card.",
      {
        mode: "prevent",
        optional: true,
        target: self,
        playAndRelocateSourceUnder: {
          filter: { ...ownDigimon, ...look("nameExact", "Harbormon") },
          from: ["digivolutionCards", "trash"],
        },
      },
    ],
  ])("%s", async (effectText, replacement) => {
    expect(await readActions(effectText)).toMatchObject([{ ...wouldLeave, ...replacement }]);
  });
});

describe("reading lasting effects", () => {
  it.each<[string, object[]]>([
    [
      "[Your Turn] While you have no Digimon other than 1 [Harbor] trait Digimon, all of your Digimon get +2000 DP.",
      [
        {
          while: {
            kind: "allOf",
            conditions: [
              { kind: "youHave", filter: harbor },
              { kind: "permanentCount", seat: "mine", op: "lte", value: 1, filter: { kind: ["Digimon"] } },
            ],
          },
        },
      ],
    ],
    [
      "[Your Turn] While this Digimon has [Harbor] or [Reef], other than [Dry Reef], in one of its traits or the [Tide] trait, it gets +2000 DP.",
      [
        {
          while: {
            kind: "anyOf",
            conditions: [
              {
                kind: "allOf",
                conditions: [
                  { filter: look("traitContains", "Harbor", "Reef") },
                  { kind: "not", condition: { filter: look("trait", "Dry Reef") } },
                ],
              },
              { filter: look("trait", "Tide") },
            ],
          },
        },
      ],
    ],
    [
      "[Your Turn] This Digimon with <Blitz> in its text gains <Piercing>.",
      [
        {
          effect: { keyword: { keyword: "Piercing" } },
          while: { kind: "selfTopHasText", filter: look("text", "Blitz") },
        },
      ],
    ],
    [
      "[Your Turn] Your opponent's effects don't affect this Digimon with [Mika] in its digivolution cards and it gets +5000 DP.",
      [
        {
          kind: "Restrict",
          restriction: "beAffected",
          byOpponentEffectsOnly: true,
          condition: { filter: look("nameExact", "Mika") },
        },
        { ...boost, amount: 5000, condition: { filter: look("nameExact", "Mika") } },
      ],
    ],
    [
      "[All Turns] This Digimon with [Harbormon] in its text can't have less than 1000 DP, and your opponent's effects can't trash its stacked cards.",
      [
        { kind: "MinDpFloor", floor: 1000, condition: { kind: "selfTopHasText" } },
        { kind: "StackTrashLock", condition: { kind: "selfTopHasText" } },
      ],
    ],
    [
      "[All Turns] While you have 1 or more memory, all of your Digimon get +1000 DP. While you have 1 or less, all of your opponent's Digimon get -1000 DP.",
      [
        { target: { filter: ownDigimon }, while: { kind: "memoryAtLeast", value: 1 } },
        { target: { filter: opponentDigimon }, while: { kind: "memoryAtMost", value: 1 } },
      ],
    ],
    [
      "[All Turns] All of your Digimon gain <Blocker> while you have a Tamer, all of your Digimon gain <Alliance>.",
      [
        { kind: "GainKeyword", ...blocker },
        { kind: "Aura", effect: { keyword: { keyword: "Alliance" } }, while: hasTamer },
      ],
    ],
    [
      "[All Turns] For each color in this [Harbor] or [Reef] trait Digimon's digivolution cards, it gets +1000 DP.",
      [
        {
          ...boost,
          scaling: { per: 1, unit: "digivolutionCardColors" },
          condition: { kind: "selfHasTrait", filter: look("trait", "Harbor", "Reef") },
        },
      ],
    ],
    [
      "[All Turns] This Digimon gets +1000 DP for each of your Tamers' colors, and gains <Security Attack +1> for every 3 of their colors.",
      [
        { ...boost, scaling: { per: 1, unit: "colors", filter: { kind: ["Tamer"] } } },
        { kind: "GainKeyword", scaling: { per: 3, unit: "colors", filter: { kind: ["Tamer"] } } },
      ],
    ],
    [
      "[Your Turn] Change <Security Attack -> to <Security Attack +> on all of your Digimon.",
      [{ kind: "SecurityAttackInvert", target: { count: "all" } }],
    ],
  ])("%s", async (effectText, actions) => {
    const read = await readActions(effectText);
    expect(read).toMatchObject(actions);
    expect(read).toHaveLength(actions.length);
  });
});

describe("reading effects that depend on a sentence around them", () => {
  const untilOpponentTurnEnd = { duration: "untilOpponentTurnEnd" };
  const weaker = { kind: "GainKeyword", keyword: { keyword: "SecurityAttack", amount: -1 }, ...untilOpponentTurnEnd };
  const modal = { kind: "Modal", choose: 1, options: [[gain], [{ kind: "SecurityManipulation", op: "trashTop" }]] };

  it.each<[string, object[]]>([
    [
      "Until the end of your opponent's turn, 1 of your opponent's Digimon gains <Security Attack -1>. If you have a [Harbormon], 3 of your opponent's Digimon gain it instead.",
      [
        {
          kind: "ConditionalBranch",
          condition: { kind: "youHave", filter: look("nameExact", "Harbormon") },
          ifTrue: [{ ...weaker, target: { count: 3 } }],
          ifFalse: [{ ...weaker, target: { count: 1 } }],
        },
      ],
    ],
    [
      "Until your opponent's turn ends, 1 of your Digimon gains <Blocker>. If during an attack, it also gets +5000 DP.",
      [
        { kind: "GainKeyword", ...blocker, ...untilOpponentTurnEnd },
        {
          kind: "ModifyDP",
          amount: 5000,
          target: { sameTarget: true },
          condition: { kind: "duringAttack" },
          ...untilOpponentTurnEnd,
        },
      ],
    ],
    [
      "Until your opponent's turn ends, 1 of your Digimon gains <Blocker> and, if you have a Tamer, gets +2000 DP.",
      [
        { kind: "GainKeyword", ...blocker, ...untilOpponentTurnEnd },
        { kind: "ModifyDP", amount: 2000, target: { sameTarget: true }, condition: hasTamer, ...untilOpponentTurnEnd },
      ],
    ],
    [
      "Until your opponent's turn ends, give 1 of their Digimon <Security Attack -1>, and for each of your Tamers, -3000 DP.",
      [
        { ...weaker, target: { filter: opponentDigimon, count: 1 } },
        {
          kind: "ModifyDP",
          amount: -3000,
          target: { sameTarget: true },
          scaling: { per: 1, filter: ownTamers },
          ...untilOpponentTurnEnd,
        },
      ],
    ],
    [
      "Until the end of your opponent's turn, change 1 of their Digimon into a color other than white.",
      [{ kind: "GrantStatic", grant: { color: "otherThanWhite" }, target: { count: 1 }, ...untilOpponentTurnEnd }],
    ],
    [
      "If this Digimon has a blue card in its digivolution cards, <Draw 1>. If there is a green card, gain 1 memory.",
      [
        { ...draw, condition: { filter: { colors: ["Blue"] } } },
        { ...gain, condition: { filter: { colors: ["Green"] } } },
      ],
    ],
    [
      "If you have a [Harbormon], <Draw 1>. Then, activate 1 of the effects below:・Gain 1 memory.・Trash your opponent's top security card.",
      [{ ...draw, condition: { kind: "youHave" } }, modal],
    ],
    [
      "If you have a Tamer, you may play 1 [Harbormon] from your trash without paying the cost. At the next end of your opponent's turn, return that Digimon to the hand.",
      [
        {
          kind: "ConditionalBranch",
          condition: hasTamer,
          ifTrue: [
            { kind: "PlayWithoutCost", bindResultAs: "playedDigimon" },
            { kind: "SubTrigger", event: "endOfTurn", on: { filter: { boundRef: "playedDigimon" } } },
          ],
        },
      ],
    ],
    [
      "If DNA digivolving, your opponent chooses 1 of their Digimon. Delete all of their other Digimon.",
      [
        {
          condition: { kind: "isDnaDigivolving" },
          ifTrue: [
            { kind: "SelectBind", chooser: "opponent", target: { count: 1, bindAs: "chosenDigimon" } },
            { kind: "Delete", target: { filter: { excludeSelectionRef: "chosenDigimon" }, count: "all" } },
          ],
        },
      ],
    ],
    [
      "1 of your Digimon may gain <Rush> for the turn and attack. At the end of that attack, delete it.",
      [
        {
          kind: "Modal",
          optional: true,
          options: [
            [{ kind: "GainKeyword" }, { kind: "Attack", target: { sameTarget: true }, deleteAtEndOfAttack: true }],
          ],
        },
      ],
    ],
    [
      "For each of your Tamers, suspend 1 of your opponent's Digimon. They don't unsuspend during your opponent's next unsuspend phase.",
      [
        { kind: "Suspend", scaling: { per: 1, filter: ownTamers }, bindResultAs: "suspendedDigimon" },
        { kind: "Restrict", target: { filter: { boundRef: "suspendedDigimon" }, count: "all" } },
      ],
    ],
    [
      "For each of your Tamers, activate this Digimon's [When Digivolving] effect.",
      [{ kind: "ReactivateEffect", fromTrigger: "WhenDigivolving", scaling: { per: 1, filter: ownTamers } }],
    ],
    [
      "For each of your opponent's Digimon, activate the effect below:・1 of your Digimon gets +3000 DP for the turn and 1 of their Digimon gets -6000 DP for the turn.",
      [
        { kind: "RepeatPerCount", action: { kind: "ModifyDP", amount: 3000, target: { filter: ownDigimon } } },
        { kind: "RepeatPerCount", action: { kind: "ModifyDP", amount: -6000, target: { filter: opponentDigimon } } },
      ],
    ],
    [
      "If your opponent has 7 or more cards in their hand, trash 1 card in their hand.",
      [{ kind: "Trash", target: { filter: { controller: "opponent", zone: "hand" }, count: 1 }, chooser: "opponent" }],
    ],
    [
      "By paying 1 memory, this blue Digimon with the [Harbor] trait unsuspends.",
      [
        {
          cost: { kind: "payMemory", memory: 1 },
          actions: [
            {
              kind: "Unsuspend",
              target: self,
              condition: { kind: "allOf", conditions: [{ filter: { colors: ["Blue"] } }, { filter: harbor }] },
            },
          ],
        },
      ],
    ],
    [
      "1 of your [Harbor] trait Digimon attacks 1 of your opponent's Digimon with fewer digivolution cards than it. It can also attack your opponent's unsuspended Digimon with this effect.",
      [{ kind: "Attack", defenderHasFewerDigivolutionCards: true, canAttackUnsuspended: true }],
    ],
    ["Gain 1 memory if you have a Tamer.", [{ ...gain, condition: hasTamer }]],
  ])("%s", async (sentences, actions) => {
    const read = await readActions(`[When Digivolving] ${sentences}`);
    expect(read).toMatchObject(actions);
    expect(read).toHaveLength(actions.length);
  });

  it("lets a Tamer suspend to hatch or to move the grown Digimon", async () => {
    const effectText =
      "[Main] You may suspend this Tamer to hatch 1 Digi-Egg card to an empty space in your breeding area, or move 1 level 3 or higher Digimon from your breeding area to your battle area.";
    expect(await readActions(effectText)).toMatchObject([
      {
        kind: "Modal",
        cost: suspendSelf,
        options: [[{ kind: "Hatch" }], [{ kind: "MovePermanent", direction: "toBattle" }]],
        optionConditions: [{ kind: "breedingAreaEmpty" }, { kind: "youHave", filter: { zone: "breeding" } }],
      },
    ]);
  });
});

describe("leaving close wordings to their author", () => {
  it.each([
    "[Your Turn] When one of your Digimon deletes an opponent's Digimon, gain 1 memory.",
    "[Your Turn] When this Digimon deletes one of your Digimon, gain 1 memory.",
    "[All Turns] When an opponent's Digimon is deleted in battle or by having 1000 DP, gain 1 memory.",
    "[Your Turn] When this Digimon activates <Digi-Burst>, gain 1 memory.",
    "[Your Turn] When one of your opponent's Digimon activates <Digi-Burst>, gain 1 memory.",
    "[Your Turn] When an effect places the top card of one of your opponent's Digimon in a Digimon's digivolution cards, gain 1 memory.",
    "[Main] When digivolving one of your Digimon into a Digimon card in your hand with [Harbor] in its name, gain 1 memory.",
    "[On Play] By trashing 1 card of the same level in your hand, <Draw 1>.",
    "[On Play] Your opponent trashes cards in their hand equal to the number of cards added to their hand by the effect.",
    "[On Play] If this activated any effect, gain 1 memory.",
    "[On Play] You may place those Digimon face-up at the bottom of your security stack.",
    "[All Turns] When one of your Digimon would leave the battle area, by placing this Digimon as its bottom digivolution card, it doesn't leave.",
    "[All Turns] When any of your Digimon would leave the battle area, by moving this Digimon from the breeding area to the battle area, they don't leave.",
    "[All Turns] When one of your Digimon would leave the battle area, by trashing its bottom 2 face-down or [Harbor] trait digivolution cards, it doesn't leave.",
    "[All Turns] When this Digimon would leave the battle area, by playing 2 [Harbormon] from your trash, place this Digimon as that Digimon's bottom digivolution card.",
    "[All Turns] When this Digimon would leave the battle area, by playing 1 [Mika] Tamer card from your trash, place this Digimon as that Digimon's bottom digivolution card.",
    "[All Turns] When one of your Digimon would leave the battle area, by playing 1 [Harbormon] from your trash, place this Digimon as that Digimon's bottom digivolution card.",
    "[All Turns] This Digimon with [Harbormon] in its text can't have less than 1000 DP, and your opponent's effects can't trash its digivolution cards.",
    "[Your Turn] Change <Security Attack +> to <Security Attack -> on all of your opponent's Digimon.",
    "[On Play] 1 of your Digimon may gain <Rush> and attack. At the end of that attack, delete it.",
    "[On Play] 2 of your green and black Digimon gain <Blocker> for the turn.",
    "[On Play] Your opponent chooses 1 of their Digimon. Delete 1 of their other Digimon.",
    "[On Play] For each of your opponent's Digimon, activate the effect below:・1 of your Digimon gets +3000 DP for the turn and <Draw 1>.",
    "[On Play] Until your opponent's turn ends, 1 of your Digimon gains <Blocker>. If during an attack, this Digimon also gets +5000 DP.",
    "[On Play] <Draw 1> and gain 1 memory if you have a Tamer.",
  ])("%s", async (effectText) => {
    expect(await readEffects({ effectText })).toBeUndefined();
  });

  it("gives up quickly on a long list of cards to digivolve into", async () => {
    const names = "[Harbormon] in its name or with ".repeat(120);
    const effectText = `[Main] When digivolving one of your Digimon into a card in your hand with ${names}[Reefmon], gain 1 memory.`;
    const start = performance.now();
    expect(await readEffects({ effectText })).toBeUndefined();
    expect(performance.now() - start).toBeLessThan(2000);
  });
});
