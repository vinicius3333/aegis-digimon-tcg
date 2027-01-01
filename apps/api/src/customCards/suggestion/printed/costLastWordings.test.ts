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
const self = { filter: { isSelfRef: true }, count: 1, isSelf: true };
const ownDigimon = { controller: "mine", kind: ["Digimon"] };
const ownTamers = { controller: "mine", kind: ["Tamer"] };
const opponentDigimon = { controller: "opponent", kind: ["Digimon"] };
const draw = { kind: "Draw", controller: "mine", amount: 1 };
const gain = { kind: "GainMemory", amount: 1 };
const trashFromHand = { kind: "trash", target: { filter: { zone: "hand", controller: "mine" }, count: 1 } };
const hasTrashed = { kind: "bindingExists", ref: "trashedCard" };
const nameExact = (name: string) => ({ nameOrTrait: [{ match: "nameExact", tokens: [name] }] });
const ownStackColors = {
  kind: "anyOf",
  conditions: [
    { kind: "youHave", filter: { ...ownDigimon, colorCountMin: 2 } },
    {
      kind: "youHave",
      filter: { zone: "digivolutionCards", colorCountMin: 2, hostFilter: { kind: ["Digimon"] } },
    },
  ],
};
const costPerSuspended = { per: 1, filter: { kind: ["Digimon", "Tamer"], suspended: true }, unit: "cards", bonus: 1 };
const pairUnderKeeper = {
  kind: "compound",
  costs: [
    { kind: "place", target: { filter: nameExact("Harbormon") }, host: { count: 1 }, bindHostAs: "costHost" },
    { kind: "place", target: { filter: nameExact("Dockmon") }, host: { filter: { boundRef: "costHost" } } },
  ],
};

describe("paying a cost whose card the effect looks at", () => {
  it.each<[string, object[]]>([
    [
      "By trashing 1 [Harbor] trait Digimon card in your hand, add the trashed card's DP to this Digimon for the turn.",
      [
        {
          kind: "CostGatedBlock",
          cost: { ...trashFromHand, bindResultAs: "trashedCard" },
          actions: [{ kind: "AddDPFromTrashedCard", target: self, duration: "forTheTurn" }],
          optional: true,
          abortOnDecline: true,
        },
      ],
    ],
    [
      "You may trash 1 card in your hand to treat this Digimon as also having the colors of the trashed card for the turn. Then, if this Digimon has 2 or more colors, <Draw 1>.",
      [
        { kind: "Trash", target: trashFromHand.target, bindResultAs: "trashedCard", optional: true },
        {
          kind: "GrantStatic",
          target: self,
          grant: "colorFromLastTrashed",
          duration: "forTheTurn",
          condition: hasTrashed,
        },
        {
          ...draw,
          condition: { kind: "allOf", conditions: [hasTrashed, { kind: "selfColorCount", op: "gte", value: 2 }] },
        },
      ],
    ],
    [
      "You may pay up to 3 memory. If you do, this Digimon gets +2000 DP for the turn for each memory paid.",
      [{ kind: "PayMemoryUpTo", maxMemory: 3, amount: 2000, target: self, duration: "forTheTurn", optional: true }],
    ],
    [
      "By deleting 1 of your [Harbormon] or [Dockmon], you may play or use 1 card with the same color as the deleted Digimon and [Piermon] in its text from your trash without paying the cost.",
      [
        {
          kind: "CostGatedBlock",
          cost: { kind: "deleteOwn" },
          actions: [
            {
              kind: "PlayWithoutCost",
              chooseDualMode: true,
              target: { filter: { kind: ["Digimon", "Tamer", "Option"], sameColorAsLastDeleted: true } },
              from: ["trash"],
              payCost: false,
              optional: true,
            },
          ],
        },
      ],
    ],
    [
      "By deleting 1 of your opponent's level 3 or lower Digimon, gain 1 memory. For each of your Tamers, add 1 to the level this effect may choose.",
      [
        {
          ...gain,
          cost: {
            kind: "deleteOwn",
            target: {
              filter: {
                ...opponentDigimon,
                levelComparison: { op: "lte", value: 3, scaling: { per: 1, filter: ownTamers, unit: "cards" } },
              },
            },
          },
          optional: true,
        },
      ],
    ],
    [
      "By unsuspending 1 of your [Harbormon] and 1 of your [Dockmon], <Draw 1>.",
      [
        {
          ...draw,
          cost: {
            kind: "unsuspendNamed",
            targets: [
              { filter: { ...nameExact("Harbormon"), controller: "mine", suspended: true }, count: 1 },
              { filter: { ...nameExact("Dockmon"), controller: "mine", suspended: true }, count: 1 },
            ],
          },
          optional: true,
        },
      ],
    ],
    [
      "Choose 1 of your other Digimon. By playing 1 level 4 or lower Digimon card from its digivolution cards, delete the chosen Digimon.",
      [
        { kind: "SelectBind", target: { filter: { ...ownDigimon, excludeSelf: true }, bindAs: "chosenDigimon" } },
        {
          kind: "Delete",
          target: { fromSelectionRef: "chosenDigimon" },
          cost: { kind: "playFromDigivolutionCards", hostTarget: { fromSelectionRef: "chosenDigimon" } },
          optional: true,
        },
      ],
    ],
  ])("%s", async (printed, actions) => {
    expect(await readEffects(`[On Play] ${printed}`)).toMatchObject([{ trigger: "OnPlay", actions }]);
  });
});

describe("accepting two linked actions together or not at all", () => {
  it.each<[string, object]>([
    [
      "By trashing 1 card in your hand, you may suspend 1 of your opponent's Digimon and attack an opponent's Digimon with this Digimon.",
      {
        options: [[{ kind: "Suspend" }, { kind: "Attack", target: self, attackTargetScope: "digimon" }]],
        cost: trashFromHand,
      },
    ],
    [
      "You may suspend 1 of your opponent's Digimon and attack with this Digimon.",
      {
        options: [
          [
            { kind: "Suspend", target: { filter: opponentDigimon } },
            { kind: "Attack", target: self },
          ],
        ],
      },
    ],
  ])("%s", async (printed, modal) => {
    expect(await readEffects(`[On Play] ${printed}`)).toMatchObject([
      { actions: [{ kind: "Modal", choose: 1, optional: true, ...modal }] },
    ]);
  });
});

describe("digivolving and playing in unusual ways", () => {
  it.each<[string, object[]]>([
    [
      "[Hand] [Main] By placing 1 [Harbormon] and [Dockmon] from your trash under 1 of your [Pier Keeper]s, digivolve it into this card as if that card is a level 4 red Digimon for a digivolution cost of 3.",
      [
        {
          kind: "Digivolve",
          target: { fromSelectionRef: "costHost" },
          into: { isSelfRef: true },
          costOverride: 3,
          virtualBase: { level: 4, colors: ["Red"] },
          cost: pairUnderKeeper,
        },
      ],
    ],
    [
      "[Main] The next time one of your red Digimon digivolves this turn, by suspending 1 of your Tamers, reduce the digivolution cost by 2.",
      [
        {
          kind: "Replacement",
          event: "wouldDigivolve",
          mode: "reduceCost",
          amount: 2,
          sourceFilter: { ...ownDigimon, colors: ["Red"] },
          cost: { kind: "suspend", target: { filter: ownTamers, count: 1 } },
          optional: true,
          duration: "forTheTurn",
        },
      ],
    ],
    [
      "[On Play] You may digivolve 1 of your Digimon into a Digimon card in your hand that can digivolve for a digivolution cost of 2 or less without paying its digivolution cost.",
      [{ kind: "Digivolve", into: { digivolutionCostMax: 2 }, from: ["hand"], payCost: false, optional: true }],
    ],
    [
      "[On Play] By placing 2 [Harbor] trait Digimon cards from your battle area, link cards or trash as 1 of your [Harbor] trait Digimon's bottom digivolution cards, that Digimon may digivolve into [Piermon] in the hand, ignoring digivolution requirements and without paying the cost.",
      [
        {
          kind: "PlaceUnder",
          target: { filter: harbor, count: 2 },
          bindHostAs: "placedHost",
          mixedSources: { battleAreaPermanents: true, linkedCards: true, trash: true },
          trackCount: "placedCards",
          optional: true,
          abortOnDecline: true,
        },
        {
          kind: "Digivolve",
          target: { filter: { boundRef: "placedHost" } },
          condition: { kind: "namedCountAtLeast", countSource: "placedCards", count: 2 },
        },
      ],
    ],
    [
      "[All Turns] When one of your level 5 Digimon would leave the battle area other than by battle, that Digimon and a card in the hand may DNA digivolve into a Digimon card with [Harbor] in its name in the hand.",
      [
        {
          kind: "Replacement",
          event: "wouldLeavePlay",
          leaveCause: "otherThanBattle",
          actions: [
            {
              kind: "DnaDigivolve",
              materials: { filter: ownDigimon, count: 1, includeRef: "triggerSubject" },
              looseMaterials: { from: ["hand"], count: 1 },
              optional: true,
            },
          ],
        },
      ],
    ],
    [
      "[All Turns] When any of your Digimon with [Harbor] in its name would leave the battle area, you may play 1 [Dock] trait Digimon card with a play cost 1 higher than that Digimon from your hand or trash without paying the cost.",
      [
        {
          kind: "Replacement",
          event: "wouldLeavePlay",
          actions: [
            {
              kind: "PlayFromZone",
              target: { filter: { playCost: { op: "eq", relativeToLeavingDigimon: 1 } }, count: 1 },
              from: ["hand", "trash"],
              payCost: false,
              optional: true,
            },
          ],
        },
      ],
    ],
    [
      "[On Play] You may play or use 1 play cost or use cost 3 or lower [Harbor] trait card from your hand without paying the cost. For each suspended Digimon or Tamer, add 1 to the cost maximum.",
      [
        {
          kind: "Modal",
          options: [
            [
              {
                kind: "PlayWithoutCost",
                target: {
                  filter: { kind: ["Digimon", "Tamer"], playCostLte: 3, playCostLteScaling: costPerSuspended },
                },
                optional: true,
              },
            ],
            [
              {
                kind: "UseOptionWithoutCost",
                filter: { kind: ["Option"], playCostLte: 3, playCostLteScaling: costPerSuspended },
                optional: true,
              },
            ],
          ],
        },
      ],
    ],
    [
      "[Main] You may play 1 [Harbormon] from your hand with the play cost reduced by 5. At turn end, delete the Digimon this effect played.",
      [
        { kind: "PlayWithoutCost", from: ["hand"], payCost: true, reduceCostBy: 5, optional: true },
        { kind: "DelayedDeletePlayed", timing: "endOfCurrentTurn" },
      ],
    ],
  ])("%s", async (effectText, actions) => {
    expect(await readEffects(effectText)).toMatchObject([{ actions }]);
  });
});

describe("fighting, attacking and deleting in unusual ways", () => {
  it.each<[string, object[]]>([
    [
      "You may have 2 of your opponent's Digimon battle.",
      [
        { kind: "SelectBind", target: { filter: opponentDigimon, count: 2, bindAs: "battlers" }, optional: true },
        {
          kind: "Battle",
          attacker: { fromSelectionRef: "battlers" },
          defender: { fromSelectionRef: "battlers" },
        },
      ],
    ],
    [
      "1 of your Tamers may attack an opponent's Digimon regardless of orientation.",
      [
        {
          kind: "Attack",
          target: { filter: ownTamers, count: 1 },
          attackTargetScope: "digimon",
          canAttackUnsuspended: true,
          optional: true,
        },
      ],
    ],
    [
      "Choose any number of your opponent's Digimon whose combined play costs are less than or equal to the play cost of 1 of your Digimon with the [Harbor] trait, and delete all of the chosen cards.",
      [
        { kind: "SelectBind", target: { filter: { ...ownDigimon, ...harbor }, count: 1, bindAs: "budgetDigimon" } },
        {
          kind: "Delete",
          target: { filter: opponentDigimon, upTo: true, totalPlayCostBudgetFromSelectionRef: "budgetDigimon" },
        },
      ],
    ],
    [
      "Choose 1 of your opponent's Digimon. Delete the chosen Digimon.",
      [
        { kind: "SelectBind", target: { filter: opponentDigimon, count: 1, bindAs: "chosenDigimon" } },
        { kind: "Delete", target: { count: 1, fromSelectionRef: "chosenDigimon" } },
      ],
    ],
    [
      "If you have a Digimon in play with 2 or more colors, or with 2 or more colors in one of its digivolution cards, <Draw 1>.",
      [{ ...draw, condition: ownStackColors }],
    ],
    [
      "1 of your opponent's Digimon gets -3000 DP for the turn. If you have a Tamer, 1 of your opponent's Digimon gets -6000 DP instead.",
      [
        {
          kind: "ConditionalBranch",
          condition: { kind: "youHave", filter: ownTamers },
          ifTrue: [{ kind: "ModifyDP", amount: -6000, duration: "forTheTurn" }],
          ifFalse: [{ kind: "ModifyDP", amount: -3000, duration: "forTheTurn" }],
        },
      ],
    ],
  ])("%s", async (printed, actions) => {
    expect(await readEffects(`[On Play] ${printed}`)).toMatchObject([{ trigger: "OnPlay", actions }]);
  });
});

describe("watching a Digimon that the sentence describes", () => {
  it.each(["suspended", "unsuspended"])("checks the name when it becomes %s", async (state) => {
    expect(await readEffects(`[All Turns] When this [Harbormon] becomes ${state}, gain 1 memory.`)).toMatchObject([
      {
        actions: [
          {
            kind: "SubTrigger",
            sourceFilter: { isSelfRef: true },
            condition: { kind: "selfHasName", names: ["Harbormon"] },
            actions: [gain],
          },
        ],
      },
    ]);
  });

  it("prevents leaving only for the named Digimon", async () => {
    expect(
      await readEffects(
        "[All Turns] When this [Harbormon] would leave the battle area, by trashing 1 of its link cards, it doesn't leave.",
      ),
    ).toMatchObject([
      {
        actions: [
          {
            kind: "Replacement",
            event: "wouldLeavePlay",
            mode: "prevent",
            condition: { kind: "selfHasName", names: ["Harbormon"] },
            cost: { kind: "trash", target: { filter: { isSelfRef: true, zone: "linked" }, count: 1 } },
            optional: true,
          },
        ],
      },
    ]);
  });

  it("watches both ways in which a Tamer goes away", async () => {
    expect(
      await readEffects("[All Turns] When one of your Tamers is deleted or returned to the hand, <Draw 1>."),
    ).toMatchObject([
      {
        actions: [
          { kind: "SubTrigger", event: "onDeletionOf", sourceFilter: ownTamers, actions: [draw] },
          {
            kind: "SubTrigger",
            event: "whenEffectAddsToHand",
            sourceFilter: { ...ownTamers, zone: "battleArea" },
            actions: [draw],
          },
        ],
      },
    ]);
  });
});

describe("leaving a close wording to its author", () => {
  it.each([
    "[When Attacking] You may trash 2 red Digimon cards in your hand to add the trashed card's DP to this Digimon for the turn.",
    "[When Attacking] You may delete 1 of your Digimon to add the trashed card's DP to this Digimon for the turn.",
    "[When Attacking] Add the trashed card's DP to this Digimon for the turn.",
    "[On Play] By suspending 1 of your Tamers, treat this Digimon as also having the colors of the trashed card for the turn.",
    "[On Play] You may pay 3 memory. If you do, this Digimon gets +2000 DP for the turn for each memory paid.",
    "[On Play] You may pay up to 3 memory. If you do, 1 of your Digimon gets +2000 DP for the turn for each memory paid.",
    "[On Play] 1 of them and any of your other Digimon may DNA digivolve into a [Harbor] trait Digimon card in the hand.",
    "[On Play] You may play 1 [Dock] trait Digimon card with a play cost 1 higher than that Digimon from your hand or trash without paying the cost.",
    "[On Play] You may play 1 Digimon card with the same color as the chosen Tamer from your hand without paying the cost.",
    "[On Play] You may have 3 Digimon battle.",
    "[On Play] Delete the chosen Digimon.",
    "[On Play] By suspending 1 of your Digimon, <Draw 1>. Trash all of the digivolution cards of your Digimon.",
    "[On Play] By unsuspending 1 of your opponent's [Harbormon] and 1 of your [Dockmon], <Draw 1>.",
    "[On Play] By deleting 1 of your opponent's Digimon, gain 1 memory. For each of your Tamers, add 1 to the level this effect may choose.",
    "[On Play] <Draw 1>. If one of your Digimon with [Harbor] in its name was deleted by this effect, gain 1 memory.",
    "[All Turns] When this [Harbor] trait Digimon is deleted, <Draw 1>.",
    "[All Turns] When one of your opponent's Tamers is deleted or returned to the hand, <Draw 1>.",
    "[All Turns] When one of your Digimon's effects adds to this Digimon's digivolution cards, <Draw 1>.",
  ])("%s", async (effectText) => {
    expect(await readEffects(effectText)).toBeUndefined();
  });
});
