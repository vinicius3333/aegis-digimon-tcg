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

async function readActions(effectText: string): Promise<unknown[] | undefined> {
  const { isComplete, script } = await suggestScript({ index, request: { effectText } });
  return isComplete && script !== null
    ? (JSON.parse(script) as ScriptPiece).effects.flatMap(({ actions = [] }) => actions)
    : undefined;
}

const harbor = { nameOrTrait: [{ match: "trait", tokens: ["Harbor"] }] };
const ownTamers = { controller: "mine", kind: ["Tamer"] };
const ownDigimon = { controller: "mine", kind: ["Digimon"] };
const opponentDigimon = { controller: "opponent", kind: ["Digimon"] };
const perTamer = { per: 1, filter: ownTamers, unit: "cards" };
const hasTamer = { kind: "youHave", filter: ownTamers };

describe("reading a condition", () => {
  it.each<[string, object]>([
    [
      "you have 2 or more [Harbor] trait Tamers with different names",
      { kind: "permanentCount", seat: "mine", filter: { ...harbor, distinctNames: true }, op: "gte", value: 2 },
    ],
    [
      "your opponent has 2 or fewer cards in their hand",
      { kind: "zoneCount", seat: "opponent", zone: "hand", op: "lte", value: 2 },
    ],
    ["there are 4 or more total Digimon", { kind: "totalDigimonCount", op: "gte", value: 4 }],
    ["there are 4 or more total Digimon and Tamers", { kind: "anyHas", countMin: 4 }],
    [
      "there are 6 or fewer total cards in both players' security stacks",
      { kind: "totalSecurityCount", op: "lte", value: 6 },
    ],
    [
      "your [Harbor] trait Tamers have 3 or more total colors",
      { kind: "zoneColorCount", cardType: "Tamer", filter: harbor, op: "gte", value: 3 },
    ],
    ["all of your Digimon have the [Harbor] trait", { kind: "allYoursMatchFilter", filter: harbor }],
    [
      "[Lanternmon] or a [Harbor] trait card is in this Digimon's digivolution cards",
      { kind: "selfDigivolutionStackMatchesFilter", filter: { or: [{}, harbor] } },
    ],
    [
      "this Digimon has 3 or more cards with different names in its digivolution cards",
      { kind: "selfDigivolutionStackDistinctNameCount", op: "gte", value: 3 },
    ],
    [
      "this Digimon's digivolution cards have 3 or more colors",
      { kind: "selfDigivolutionStackDistinctColorCount", op: "gte", value: 3 },
    ],
    ["it digivolved into a Digimon with the same level", { kind: "triggerDigivolvedSameLevel" }],
  ])("if %s", async (wording, condition) => {
    expect(await readActions(`[When Digivolving] If ${wording}, gain 1 memory.`)).toMatchObject([
      { kind: "GainMemory", amount: 1, condition },
    ]);
  });
});

describe("reading an amount that grows", () => {
  it.each<[string, object[]]>([
    [
      "Gain 1 memory for every 2 [Harbor] trait cards in your trash.",
      [{ kind: "GainMemory", scaling: { per: 2, filter: { ...harbor, zone: "trash" } } }],
    ],
    [
      "For each color your Tamers have, gain 1 memory.",
      [{ kind: "GainMemory", scaling: { per: 1, filter: ownTamers, unit: "colors" } }],
    ],
    [
      "Trash 2 cards in your hand. For each card trashed, gain 1 memory.",
      [
        { kind: "Trash", trackCount: "trashedCount" },
        { kind: "GainMemory", scaling: { per: 1, unit: "namedCount", countSource: "trashedCount" } },
      ],
    ],
    [
      "1 of your Digimon gets +2000 DP for the turn for each of its face-down digivolution cards.",
      [
        {
          kind: "ModifyDP",
          target: { filter: ownDigimon, count: 1 },
          scaling: { per: 1, filter: { faceDown: true }, unit: "targetFaceDownDigivolutionCards" },
        },
      ],
    ],
  ])("%s", async (wording, actions) => {
    expect(await readActions(`[On Play] ${wording}`)).toMatchObject(actions);
  });
});

describe("reading a limit that changes", () => {
  it.each<[string, object[]]>([
    [
      "Delete 1 of your opponent's Digimon with 3000 DP or less. For each of your Tamers, add 2000 to this effect's DP maximum.",
      [
        {
          kind: "Delete",
          target: { filter: { ...opponentDigimon, dp: { op: "lte", value: 3000 } } },
          dpCeilingScaling: { ...perTamer, amount: 2000 },
        },
      ],
    ],
    [
      "Return 1 of your opponent's level 3 or lower Digimon to the hand. For each of your Tamers, add 1 to this effect's level maximum.",
      [{ kind: "Return", to: "hand", scaling: { ...perTamer, levelCeilingAdd: 1 } }],
    ],
    [
      "Delete 1 of your opponent's level 3 or lower Digimon. If you have a Tamer, add 1 to this effect's level maximum.",
      [
        {
          kind: "ConditionalBranch",
          condition: hasTamer,
          ifTrue: [{ target: { filter: { levelComparison: { op: "lte", value: 4 } } } }],
          ifFalse: [{ target: { filter: { levelComparison: { op: "lte", value: 3 } } } }],
        },
      ],
    ],
    [
      "Suspend 1 of your opponent's Digimon. For each of your Tamers, add 1 to the number of Digimon this effect may choose.",
      [{ kind: "Suspend", target: { count: 1, countModifier: { amount: 1, scaling: perTamer } } }],
    ],
    [
      "Suspend 1 of your opponent's Digimon. If you have a Tamer, add 2 to the number of Digimon this effect may choose.",
      [{ kind: "Suspend", target: { count: 1, countModifier: { amount: 2, condition: hasTamer } } }],
    ],
    [
      "You may play 1 [Harbor] trait Digimon card from your hand with the play cost reduced by 3. If you have a Tamer, reduce this effect's play cost by 2.",
      [{ kind: "PlayWithoutCost", reduceCostBy: 3, reduceCostByIf: { amount: 2, condition: hasTamer } }],
    ],
    [
      "Suspend 1 of your opponent's Digimon with a level less than or equal to the number of cards in your hand.",
      [
        {
          kind: "Suspend",
          target: {
            filter: { levelComparison: { op: "lte", value: 0, scaling: { per: 1, filter: { zone: "hand" } } } },
          },
        },
      ],
    ],
    [
      "Delete 1 of your opponent's Digimon with as high or lower a level as this Digimon.",
      [
        { kind: "SelectBind", target: { isSelf: true, bindAs: "thisDigimon" } },
        {
          kind: "Delete",
          target: { filter: { relativeTo: { attr: "level", op: "lte", selectionRef: "thisDigimon" } } },
        },
      ],
    ],
  ])("%s", async (wording, actions) => {
    expect(await readActions(`[On Play] ${wording}`)).toMatchObject(actions);
  });
});

describe("leaving a condition or a count to its author when its rule is unclear", () => {
  it.each([
    "[On Play] Delete 1 of your opponent's Digimon. Then, gain 1 memory for each of its digivolution cards.",
    "[On Play] 1 of your Digimon gets +1000 DP for the turn for each of its digivolution cards.",
    "[Your Turn] When one of your opponent's Digimon is deleted, gain 1 memory for each of its digivolution cards.",
    "[On Play] Trash the top 3 cards of your deck. For each Digimon card trashed, gain 1 memory.",
    "[On Play] If your Digimon have 3 or more colors, gain 1 memory.",
    "[On Play] If you have more luck than your opponent, gain 1 memory.",
    "[On Play] Gain 1 memory for each time this effect resolved.",
    "[On Play] Suspend 1 of your opponent's Digimon. For each of your Tamers, add 1000 to this effect's DP maximum.",
    "[On Play] If this effect deleted a Digimon, gain 1 memory.",
  ])("%s", async (effectText) => {
    expect(await readActions(effectText)).toBeUndefined();
  });

  it("gives up quickly on a long list of limits it does not know", async () => {
    const effectText = `[On Play] Delete 1 Digimon. ${"For each of your Tamers, add 1 to the ".repeat(40)} maximum.`;
    const start = performance.now();
    expect(await readActions(effectText)).toBeUndefined();
    expect(performance.now() - start).toBeLessThan(2000);
  });
});
