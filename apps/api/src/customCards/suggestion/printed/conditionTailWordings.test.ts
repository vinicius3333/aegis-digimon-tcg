import type { SuggestCustomScriptRequest } from "@aegis/shared/customCards/CustomScriptSuggestionContracts";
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

async function readEffects(request: SuggestCustomScriptRequest): Promise<unknown[] | undefined> {
  const { isComplete, script } = await suggestScript({ index, request });
  return isComplete && script !== null ? (JSON.parse(script) as ScriptPiece).effects : undefined;
}

const ownDigimon = { controller: "mine", kind: ["Digimon"] };
const opponentDigimon = { controller: "opponent", kind: ["Digimon"] };
const ownTamers = { controller: "mine", kind: ["Tamer"] };
const self = { filter: { isSelfRef: true }, count: 1, isSelf: true };
const draw = { kind: "Draw", controller: "mine", amount: 1 };
const gain = { kind: "GainMemory", amount: 1 };
const named = { nameOrTrait: [{ match: "nameExact", tokens: ["Harbormon"] }] };
const harbor = { nameOrTrait: [{ match: "trait", tokens: ["Harbor"] }] };
const deletedStack = { kind: "selfDigivolutionStackHasTrait", filter: named };
const hadCards = { kind: "selfHadDigivolutionCards" };
const suspendSelf = { kind: "suspend", target: self };
const tested = { bindAs: "testedDigimon", count: 1 };
const isTested = (facts: object) => ({ kind: "anyHas", filter: { boundRef: "testedDigimon", ...facts } });
const isSubject = (filter: object) => ({ kind: "triggerSubjectMatchesFilter", filter });
const suspendOne = { kind: "Suspend", target: { ...tested, filter: opponentDigimon } };

describe("reading what is known about a Digimon that was deleted", () => {
  it.each<[string, object]>([
    ["[On Deletion] If this Digimon had [Harbormon] in its digivolution cards, <Draw 1>.", deletedStack],
    ["[On Deletion] If [Harbormon] is in this Digimon's digivolution cards, <Draw 1>.", deletedStack],
    [
      "[On Deletion] If a card with the [Harbor] trait is in this Digimon's digivolution cards, <Draw 1>.",
      { kind: "selfDigivolutionStackHasTrait", filter: harbor },
    ],
    ["[On Deletion] If this Digimon had digivolution cards, <Draw 1>.", hadCards],
    ["[On Deletion] If this Digimon has 1 or more digivolution cards, <Draw 1>.", hadCards],
    ["[On Deletion] If this Digimon had no digivolution cards, <Draw 1>.", { kind: "not", condition: hadCards }],
  ])("%s", async (effectText, condition) => {
    expect(await readEffects({ effectText })).toMatchObject([
      { trigger: "OnDeletion", actions: [{ ...draw, condition }] },
    ]);
  });

  it.each<[string, object]>([
    [
      "[All Turns] When this Digimon is deleted other than in battle, <Draw 1>.",
      { condition: { kind: "not", condition: { kind: "triggerRemovalCause", removalCause: "byBattle" } } },
    ],
    ["[Your Turn] When this Digimon is deleted, <Draw 1>.", { turnCondition: "yourTurn" }],
  ])("%s", async (effectText, frame) => {
    expect(await readEffects({ effectText })).toMatchObject([{ trigger: "OnDeletion", ...frame, actions: [draw] }]);
  });
});

describe("reading what a player writes after 'When'", () => {
  it.each<[string, object]>([
    [
      "[All Turns] When your opponent's security is checked, gain 1 memory.",
      {
        trigger: "OnSecurityCheck",
        condition: { kind: "triggerRemovedSecuritySeat", seat: "opponent" },
        actions: [gain],
      },
    ],
    [
      "[Opponent's Turn] When your opponent moves a Digimon from their breeding area, <Draw 1>.",
      { actions: [{ event: "whenOpponentMovedFromBreeding", sourceFilter: opponentDigimon, actions: [draw] }] },
    ],
    [
      "[Your Turn] When this Digimon deletes another Digimon, gain 1 memory.",
      {
        trigger: "OnDestroyedAnyone",
        turnCondition: "yourTurn",
        condition: { kind: "allOf" },
        actions: [gain],
      },
    ],
    [
      "[All Turns] When this Digimon blocks, gain 1 memory.",
      { actions: [{ event: "whenBlockerActivated", sourceFilter: { isSelfRef: true }, actions: [gain] }] },
    ],
    [
      "[Your Turn] When your Digimon are played or digivolve, by suspending this Tamer, gain 1 memory.",
      {
        actions: ["whenPlayed", "whenOneOfYoursDigivolves"].map((event) => ({
          event,
          actions: [{ ...gain, cost: suspendSelf, optional: true, abortOnDecline: true }],
        })),
      },
    ],
  ])("%s", async (effectText, effect) => {
    expect(await readEffects({ effectText })).toMatchObject([effect]);
  });

  it.each<[string, object]>([
    ["it has <Blocker>", { keywords: ["Blocker"] }],
    ["it has 5000 DP or less", { dp: { op: "lte", value: 5000 } }],
    ["it has no digivolution cards", { digivolutionCards: "none" }],
    ["that Digimon has a play cost of 5 or less", { playCostLte: 5 }],
    ["any of them have the [Harbor] trait", harbor],
  ])("[Your Turn] When one of your Digimon is played, if %s, gain 1 memory.", async (fact, filter) => {
    const effectText = `[Your Turn] When one of your Digimon is played, if ${fact}, gain 1 memory.`;
    expect(await readEffects({ effectText })).toMatchObject([
      { actions: [{ event: "whenPlayed", actions: [{ ...gain, condition: isSubject(filter) }] }] },
    ]);
  });
});

describe("reading conditions about a chosen Digimon", () => {
  it.each<[string, object[]]>([
    [
      "[On Play] Suspend 1 of your opponent's Digimon. If it has <Blocker>, <Draw 1>.",
      [suspendOne, { ...draw, condition: isTested({ keywords: ["Blocker"] }) }],
    ],
    [
      "[On Play] Suspend 1 of your opponent's Digimon. If that Digimon is level 4 or lower, <Draw 1>.",
      [suspendOne, { ...draw, condition: isTested({ levelComparison: { op: "lte", value: 4 } }) }],
    ],
    [
      "[On Play] Suspend 1 of your opponent's Digimon. If it has no digivolution cards, delete it.",
      [
        suspendOne,
        { kind: "Delete", target: { sameTarget: true }, condition: isTested({ digivolutionCards: "none" }) },
      ],
    ],
    [
      "[On Play] 1 of your Digimon gets +3000 DP for the turn. If it has 12000 DP or more, gain 1 memory.",
      [{ kind: "ModifyDP" }, { ...gain, condition: { kind: "lastTargetDpAtLeast", value: 12000 } }],
    ],
    [
      "[When Digivolving] If [Harbormon] is in this Digimon's digivolution cards, it gains <Blocker> until the end of your opponent's turn.",
      [{ kind: "GainKeyword", target: self, condition: { filter: named }, duration: "untilOpponentTurnEnd" }],
    ],
    [
      "[When Attacking] If this Digimon is attacking a Digimon with higher DP, gain 1 memory.",
      [{ ...gain, condition: { kind: "lastTargetDpGreaterThanSelf" } }],
    ],
    [
      "[On Play] Gain 1 memory. At the end of the turn, delete this Digimon.",
      [gain, { kind: "Delete", target: self, at: "endOfTurn" }],
    ],
  ])("%s", async (effectText, actions) => {
    expect(await readEffects({ effectText })).toMatchObject([{ actions }]);
  });
});

describe("reading rules that last", () => {
  it.each<[string, object[]]>([
    [
      "[All Turns] As long as you have a Tamer, this Digimon gets +1000 DP.",
      [{ kind: "Aura", while: { kind: "youHave", filter: ownTamers }, target: self }],
    ],
    [
      "[Your Turn] While you have no Digimon other than [Harbor] trait Digimon, all of your Digimon get +2000 DP.",
      [
        {
          kind: "Aura",
          while: { kind: "youHaveNone", filter: { excludeNameOrTrait: harbor.nameOrTrait } },
          target: { filter: ownDigimon, count: "all" },
        },
      ],
    ],
    [
      "[Your Turn] Players can't reduce play costs.",
      [{ kind: "RestrictCostReduction", costType: "play", seat: "any" }],
    ],
    [
      "[On Play] Neither player's Digimon can be deleted in battle for the turn.",
      [{ kind: "Restrict", restriction: "beDeletedInBattle", target: { filter: { controller: "any" }, count: "all" } }],
    ],
  ])("%s", async (effectText, actions) => {
    expect(await readEffects({ effectText })).toMatchObject([{ actions }]);
  });
});

it.each<[string, object]>([
  ["If you have a Tamer", { kind: "youHave", filter: ownTamers }],
  ["If you have 3 or fewer cards in your hand", { kind: "zoneCount", zone: "hand", op: "lte", value: 3 }],
])("keeps every later sentence behind the cost: %s", async (lead, condition) => {
  const effectText = `[On Play] ${lead}, by trashing 1 card in your hand, <Draw 1>. Then, gain 1 memory.`;
  expect(await readEffects({ effectText })).toMatchObject([
    { actions: [{ kind: "CostGatedBlock", condition, cost: { kind: "trash" }, actions: [draw, gain] }] },
  ]);
});

describe("leaving a condition to its author when its answer is unclear", () => {
  it.each([
    "[On Deletion] If this Digimon had 3 or more digivolution cards, <Draw 1>.",
    "[On Deletion] If this Digimon was deleted by an opponent's effect, gain 1 memory.",
    "[Your Turn] When this Digimon deletes an opponent's Digimon, gain 1 memory.",
    "[When Digivolving] If this Digimon had digivolution cards, <Draw 1>.",
    "[When Attacking] This Digimon gets +2000 DP when battling an opponent's Digimon.",
    "[On Play] If this Digimon is attacking a Digimon with higher DP, gain 1 memory.",
    "[When Attacking] Suspend 1 of your opponent's Digimon. If this Digimon is attacking a Digimon with higher DP, gain 1 memory.",
    "[On Play] Suspend 2 of your opponent's Digimon. If it has <Blocker>, <Draw 1>.",
    "[On Play] 2 of your Digimon get +3000 DP for the turn. If it has 12000 DP or more, gain 1 memory.",
    "[On Play] Delete 1 of your opponent's Digimon. If it had the [Harbor] trait, <Draw 1>.",
    "[On Play] Return 1 of your opponent's Digimon to the hand. If it has 5000 DP or less, <Draw 1>.",
    "[When Attacking] If it has <Blocker>, <Draw 1>.",
    "[When Digivolving] If you have a Tamer, 1 of your Digimon gets +3000 DP for the turn. Then, unsuspend it.",
    "[Opponent's Turn] When an opponent's Digimon attacks, unsuspend this Digimon. At the end of the turn, delete this Digimon.",
    "[All Turns] When this Digimon becomes suspended, delete this Digimon at the end of the turn.",
    "[On Play] Until your opponent's turn ends, 1 of your Digimon gains <Blocker>. If during an attack, it also gets +5000 DP.",
    "[On Play] All of your opponent's Digimon lose <Blocker> until the end of your opponent's turn.",
  ])("%s", async (effectText) => {
    expect(await readEffects({ effectText })).toBeUndefined();
  });
});
