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

async function readEffect(effectText: string): Promise<ScriptPiece["effects"][number] | undefined> {
  const { isComplete, script } = await suggestScript({ index, request: { effectText } });
  return isComplete && script !== null ? (JSON.parse(script) as ScriptPiece).effects[0] : undefined;
}

const harbor = { nameOrTrait: [{ match: "trait", tokens: ["Harbor"] }] };
const digimon = { kind: ["Digimon"] };
const tamer = { kind: ["Tamer"] };
const own = { ...digimon, controller: "mine" };
const opponents = { ...digimon, controller: "opponent" };
const self = { isSelfRef: true };

describe("reading the event that starts an effect", () => {
  it.each<[string, object[]]>([
    [
      "your opponent uses an Option card",
      [{ event: "whenOptionUsed", sourceFilter: { kind: ["Option"], controller: "opponent" } }],
    ],
    ["you use an Option card", [{ event: "whenOptionUsed", sourceFilter: { kind: ["Option"], controller: "mine" } }]],
    [
      "you play a Tamer or a [Harbor] trait Digimon",
      [{ event: "whenPlayed", sourceFilter: { controller: "mine", or: [tamer, { ...digimon, ...harbor }] } }],
    ],
    [
      "you or your opponent plays a Digimon",
      [{ event: "whenPlayed", sourceFilter: { ...digimon, controller: "any" } }],
    ],
    [
      "any of your cards with the [Harbor] trait are played",
      [{ event: "whenPlayed", sourceFilter: { ...harbor, controller: "mine" } }],
    ],
    [
      "an effect plays or digivolves one of your opponent's Digimon",
      [
        { event: "whenPlayed", sourceFilter: { ...opponents, byEffect: true } },
        { event: "whenOneOfYoursDigivolves", sourceFilter: { ...opponents, byEffect: true } },
      ],
    ],
    [
      "any of your Digimon digivolve from the trash",
      [{ event: "whenOneOfYoursDigivolves", fireCondition: { kind: "digivolvedFromZone", zone: "trash" } }],
    ],
    [
      "one of your Digimon with [Tideling] in its digivolution cards attacks",
      [
        {
          event: "whenAttacking",
          sourceFilter: { ...own, digivolutionStackNameOrTrait: [{ tokens: ["Tideling"], match: "nameExact" }] },
        },
      ],
    ],
    [
      "this Digimon is attacked",
      [
        {
          event: "whenOpponentAttacks",
          sourceFilter: opponents,
          fireCondition: { kind: "triggerDefenderMatchesFilter", filter: self },
        },
      ],
    ],
    [
      "this Digimon deletes one of your opponent's level 6 or higher Digimon in battle",
      [
        {
          event: "whenDeletesInBattle",
          sourceFilter: self,
          fireCondition: { kind: "triggerDeletedLevelAtLeast", value: 6 },
        },
      ],
    ],
    [
      "one of your opponent's Digimon is deleted in battle",
      [
        {
          event: "onDeletionOf",
          sourceFilter: opponents,
          fireCondition: { kind: "triggerRemovalCause", removalCause: "byBattle" },
        },
      ],
    ],
    [
      "one of your opponent's Digimon returns to the hand",
      [{ event: "whenDigimonReturnsToHand", sourceFilter: opponents }],
    ],
    [
      "effects trash any of your Digimon's digivolution cards",
      [{ event: "whenDigivolutionTrashed", sourceFilter: { ...own, byEffect: true } }],
    ],
    [
      "effects add digivolution cards under any of your [Harbor] trait Digimon",
      [{ event: "onAddDigivolutionCards", sourceFilter: { ...own, ...harbor, byEffect: true } }],
    ],
    [
      "effects add cards to your opponent's hand or trash cards from under your Tamers",
      [
        { event: "whenEffectAddsToOpponentHand" },
        { event: "whenDigivolutionTrashed", sourceFilter: { ...tamer, controller: "mine", byEffect: true } },
      ],
    ],
    [
      "your opponent uses an Option card or plays a Tamer",
      [
        { event: "whenOptionUsed", sourceFilter: { kind: ["Option"], controller: "opponent" } },
        { event: "whenPlayed", sourceFilter: { ...tamer, controller: "opponent" } },
      ],
    ],
    [
      "a Tamer card is placed under one of your Digimon",
      [{ event: "onAddDigivolutionCards", sourceFilter: own, addedDigivolutionCardFilter: tamer }],
    ],
    ["your security stack is reduced", [{ event: "whenSecurityRemoved", sourceFilter: { controller: "mine" } }]],
    ["a security card is removed", [{ event: "whenSecurityRemoved", sourceFilter: { controller: "any" } }]],
    ["a card is removed from security", [{ event: "whenSecurityRemoved", sourceFilter: { controller: "any" } }]],
    ["one of your security cards is removed", [{ event: "whenSecurityRemoved", sourceFilter: { controller: "mine" } }]],
    [
      "your opponent's security card is removed",
      [{ event: "whenSecurityRemoved", sourceFilter: { controller: "opponent" } }],
    ],
    [
      "face-up [Harbor] trait cards are placed in your security stack",
      [
        {
          event: "whenAddSecurity",
          fireCondition: {
            kind: "allOf",
            conditions: [{ kind: "triggerSecurityIsYours" }, { kind: "triggerAddedSecurityHasTrait", filter: harbor }],
          },
        },
      ],
    ],
  ])("%s", async (wording, watchers) => {
    expect(await readEffect(`[All Turns] When ${wording}, <Draw 1>.`)).toMatchObject({
      trigger: "AllTurns",
      actions: watchers.map((watcher) => ({
        kind: "SubTrigger",
        ...watcher,
        actions: [{ kind: "Draw", controller: "mine", amount: 1 }],
      })),
    });
  });

  it("reads a security check of this Digimon as its own timing", async () => {
    const effectText = "[Your Turn] When this Digimon checks your opponent's security stack, <Draw 1>.";
    expect(await readEffect(effectText)).toMatchObject({
      trigger: "OnSecurityCheck",
      turnCondition: "yourTurn",
      condition: { kind: "triggerAttackerIsSelf" },
      actions: [{ kind: "Draw" }],
    });
  });
});

describe("leaving a trigger to its author when no event says the same", () => {
  it.each([
    "a player uses a red Option card",
    "you would use a Tamer card",
    "a red Digimon card is trashed from your hand",
    "one of your Tamers returns to the hand",
    "one of your level 5 Digimon returns to the hand",
    "one of your Digimon deletes one of your opponent's [Harbor] trait Digimon in battle",
    "this Digimon deletes 2 of your opponent's Digimon in battle",
    "effects trash face-down digivolution cards from this Digimon",
    "face-up level 5 cards are placed in your security stack",
  ])("%s", async (wording) => {
    expect(await readEffect(`[All Turns] When ${wording}, <Draw 1>.`)).toBeUndefined();
  });
});
