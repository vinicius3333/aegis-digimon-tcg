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

async function readEffect(effectText: string): Promise<unknown> {
  const { isComplete, script } = await suggestScript({ index, request: { effectText } });
  return isComplete && script !== null ? (JSON.parse(script) as ScriptPiece).effects[0] : undefined;
}

const self = { filter: { isSelfRef: true }, count: 1, isSelf: true };
const mine = { controller: "mine" };
const draw = { kind: "Draw", amount: 1 };
const gain = { kind: "GainMemory", amount: 1 };
const harbormon = { nameOrTrait: [{ tokens: ["Harbormon"], match: "nameExact" }] };

describe("reading rules that only custom cards use", () => {
  it.each<[string, object]>([
    [
      "[All Turns][Once Per Turn] When you gain memory by an effect, <Draw 1>.",
      { event: "whenEffectGainsMemory", sourceFilter: mine, actions: [draw] },
    ],
    [
      "[All Turns][Once Per Turn] When you draw a card by an effect, gain 1 memory.",
      { event: "whenEffectDraws", sourceFilter: mine, actions: [gain] },
    ],
  ])("%s", async (effectText, watcher) => {
    expect(await readEffect(effectText)).toMatchObject({
      trigger: "AllTurns",
      frequency: "OncePerTurn",
      actions: [{ kind: "SubTrigger", ...watcher }],
    });
  });

  it.each<[string, object]>([
    [
      "[Your Turn] This Digimon can't be blocked by Digimon with 5000 DP or less.",
      { kind: "Restrict", restriction: "cantBeBlocked", target: self, blockers: { dp: { op: "lte", value: 5000 } } },
    ],
    [
      "[Your Turn] Your opponent's Digimon can't activate [On Deletion] effects.",
      { kind: "DisableTimingEffect", target: { count: "all" }, timings: ["onDeletion"] },
    ],
    [
      "[Your Turn] Your opponent's Digimon can't activate [On Play] or [On Deletion] effects.",
      { kind: "DisableTimingEffect", target: { count: "all" }, timings: ["onPlay", "onDeletion"] },
    ],
    [
      "[When Digivolving] If you digivolved from a level 5 Digimon, gain 1 memory.",
      { ...gain, condition: { kind: "digivolvedFromMatchesFilter", filter: { levels: [5] } } },
    ],
    [
      "[When Digivolving] If you digivolved from [Harbormon], <Draw 1>.",
      { ...draw, condition: { kind: "digivolvedFromMatchesFilter", filter: harbormon } },
    ],
    [
      '[On Play] This Digimon gains "[End of Attack] Unsuspend this Digimon." for the turn.',
      {
        kind: "GainTriggeredEffect",
        target: self,
        gainedTrigger: "EndOfAttack",
        gainedActions: [{ kind: "Unsuspend", target: self }],
        duration: "forTheTurn",
      },
    ],
    [
      "[On Deletion] You may play 1 [Harbormon] from this Digimon's digivolution cards without paying the cost.",
      {
        kind: "PlayWithoutCost",
        target: { filter: harbormon, count: 1 },
        fromOwnDigivolutionStack: true,
        payCost: false,
        optional: true,
      },
    ],
  ])("%s", async (effectText, action) => {
    expect(await readEffect(effectText)).toMatchObject({ actions: [action] });
  });
});

describe("refusing the same rules where the game has no answer", () => {
  it.each([
    "[When Attacking] If this Digimon digivolved from a level 5 Digimon, gain 1 memory.",
    "[On Play] If you digivolved from a level 5 Digimon, gain 1 memory.",
    "[Your Turn] Your opponent's Digimon can't activate [Security] effects.",
    "[Your Turn] This Digimon can't be blocked by Digimon with less DP than this Digimon.",
    "[On Deletion] You may use 1 Option card from this Digimon's digivolution cards without paying the cost.",
  ])("%s", async (effectText) => {
    expect(await readEffect(effectText)).toBeUndefined();
  });
});
