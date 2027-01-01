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

const trait = { nameOrTrait: [{ match: "trait", tokens: ["Harbor"] }] };
const named = (name: string) => ({ nameOrTrait: [{ match: "nameExact", tokens: [name] }] });
const contains = (name: string) => ({ nameOrTrait: [{ match: "name", tokens: [name] }] });
const self = { filter: { isSelfRef: true }, count: 1, isSelf: true };
const subject = { filter: {}, count: 1, sourceRef: "triggerSubject" };
const free = { kind: "PlayWithoutCost", payCost: false };

describe("reading which cards an [On Play] effect plays and where they come from", () => {
  it.each<[string, object[]]>([
    [
      "You may play 1 level 3 Digimon card from your trash or 1 [Harbor] trait Digimon card from this Digimon's digivolution cards without paying the cost.",
      [
        {
          kind: "Modal",
          choose: 1,
          optional: true,
          options: [
            [{ ...free, from: ["trash"], target: { filter: { levels: [3] }, count: 1 } }],
            [{ ...free, fromOwnDigivolutionStack: true, target: { filter: trait, count: 1 } }],
          ],
        },
      ],
    ],
    [
      "You may play 1 of each [Harbor] trait card with different names from this Digimon's digivolution cards without paying the costs.",
      [
        {
          ...free,
          from: ["digivolutionCards"],
          target: { filter: { ...trait, hostFilter: { isSelfRef: true } }, count: "all", distinctNames: true },
          optional: true,
        },
      ],
    ],
    [
      "You may play 1 Digimon card without the same name as the cards in your battle area or trash from your hand without paying the cost.",
      [{ ...free, from: ["hand"], notSameNameAs: ["battleArea", "trash"], optional: true }],
    ],
    [
      "You may play 1 [Harbor] trait card with a play cost equal to or lower than the number of digivolution cards of 1 of your [Harbormon]'s from your hand without paying the cost.",
      [
        {
          ...free,
          from: ["hand"],
          target: {
            filter: {
              ...trait,
              playCostLte: 0,
              playCostLteScaling: {
                per: 1,
                unit: "digivolutionCardsOfFiltered",
                filter: { ...named("Harbormon"), controller: "mine" },
              },
            },
            count: 1,
          },
        },
      ],
    ],
    [
      "If it's your turn, search your security stack. This Digimon may digivolve into a Digimon card with the [Harbor] trait among them without paying the cost. Then, shuffle your security stack. If this effect digivolved, <Draw 1>.",
      [
        {
          kind: "ConditionalBranch",
          condition: { kind: "isYourTurn" },
          ifTrue: [
            { kind: "Search", searchZone: "security", to: "revealed" },
            { kind: "Digivolve", target: self, from: ["security"], payCost: false },
            { kind: "SecurityManipulation", op: "shuffle" },
            { kind: "Draw", amount: 1, condition: { kind: "ifThisEffectDigivolved" } },
          ],
        },
      ],
    ],
  ])("reads %s", async (body, actions) => {
    expect(await readEffects(`[On Play] ${body}`)).toMatchObject([{ trigger: "OnPlay", actions }]);
  });

  it.each([
    "You may play 1 of each [Harbor] trait Option card with different names from this Digimon's digivolution cards without paying the costs.",
    "You may play 1 [Harbor] trait card with a play cost equal to or lower than the number of digivolution cards of 2 of your [Harbormon]'s from your hand without paying the cost.",
    "You may play 1 [Harbormon] if that Digimon has [Lantern] in its name or 1 [Lanternmon] if it has [Harbor] in its name from your hand without paying the cost.",
    "You may play 1 Digimon card of the same level from your hand without paying the cost.",
    "You may change the attack target to the Digimon played by this effect.",
    "If you played, <Draw 1>.",
    "You may play 1 [Harbor Boat] Token without paying the cost.",
  ])("refuses %s", async (body) => {
    expect(await readEffects(`[On Play] ${body}`)).toBeUndefined();
  });
});

describe("reading plays and digivolutions inside a watch", () => {
  it.each<[string, object]>([
    [
      "[Your Turn] When any of your Digimon digivolve, you may play 1 [Harbormon] if that Digimon has [Lantern] in its name or 1 [Lanternmon] if it has [Harbor] in its name from your hand or trash without paying the cost.",
      {
        actions: [
          {
            kind: "SubTrigger",
            event: "whenOneOfYoursDigivolves",
            actions: [
              {
                kind: "Modal",
                options: [
                  [{ ...free, target: { filter: named("Harbormon") }, from: ["hand", "trash"] }],
                  [{ ...free, target: { filter: named("Lanternmon") }, from: ["hand", "trash"] }],
                ],
                optionConditions: [
                  { kind: "triggerSubjectMatchesFilter", filter: contains("Lantern") },
                  { kind: "triggerSubjectMatchesFilter", filter: contains("Harbor") },
                ],
                optional: true,
              },
            ],
          },
        ],
      },
    ],
    [
      "[Opponent's Turn] When any of your opponent's Digimon attack, you may play 1 [Harbormon] from this Digimon's digivolution cards without paying the cost. If you played, you may change the attack target to the Digimon played by this effect.",
      {
        actions: [
          {
            kind: "SubTrigger",
            event: "whenOpponentAttacks",
            actions: [
              { ...free, fromOwnDigivolutionStack: true, optional: true, bindResultAs: "playedDigimon" },
              {
                kind: "RedirectAttack",
                target: { filter: { boundRef: "playedDigimon" }, count: 1 },
                condition: { kind: "ifThisEffectActed" },
                optional: true,
              },
            ],
          },
        ],
      },
    ],
    [
      '[Your Turn] When one of your Digimon would digivolve into a Digimon with [Harbor] in its name, that Digimon gains "[When Digivolving] <Blitz>" for the turn.',
      {
        actions: [
          {
            kind: "Replacement",
            event: "wouldDigivolve",
            sourceFilter: { controller: "mine", kind: ["Digimon"] },
            into: contains("Harbor"),
            actions: [{ kind: "GainKeyword", keyword: { keyword: "Blitz" }, target: subject, duration: "forTheTurn" }],
          },
        ],
      },
    ],
    [
      "[Your Turn] When a card with the [Harbor] trait is played, <Draw 1>. When a card with the [Lantern] trait is played, gain 1 memory.",
      {
        actions: [
          { kind: "SubTrigger", event: "whenPlayed", actions: [{ kind: "Draw", amount: 1 }] },
          { kind: "SubTrigger", event: "whenPlayed", actions: [{ kind: "GainMemory", amount: 1 }] },
        ],
      },
    ],
    [
      "[Your Turn] [Once Per Turn] When a [Harbor] trait card would link to this Digimon, you may reduce the cost by 1.",
      {
        frequency: "OncePerTurn",
        actions: [
          { kind: "GrantLinkCostReduction", target: self, amount: 1, whenLinkingTrait: ["Harbor"], oncePerTurn: true },
        ],
      },
    ],
    [
      "[Security] [End of Opponent's Turn] Play this card without paying the cost.",
      { trigger: "EndOfOpponentsTurn", isSecurity: true, actions: [{ ...free, target: self }] },
    ],
  ])("reads %s", async (text, effect) => {
    expect(await readEffects(text)).toMatchObject([effect]);
  });

  it.each([
    "[Your Turn] When a [Harbor] trait card is played, <Draw 1>. When that Digimon attacks, gain 1 memory.",
    "[Your Turn] When a card with [Harbor] in its name would link to this Digimon, you may reduce the cost by 1.",
    "[Security] [End of Opponent's Turn] Play this card suspended without paying the cost.",
    "[Security] [End of Opponent's Turn] Play this card with the cost reduced by 2.",
    "[End of Your Turn] You may play this card without paying the cost.",
    "[All Turns] When your opponent's security stack is checked, if that card is a [Harbor] trait Digimon card, play it without battling and without paying the cost.",
  ])("refuses %s", async (text) => {
    expect(await readEffects(text)).toBeUndefined();
  });
});
