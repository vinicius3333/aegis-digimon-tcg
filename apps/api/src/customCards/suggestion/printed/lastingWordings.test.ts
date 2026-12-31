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

const self = { filter: { isSelfRef: true }, count: 1, isSelf: true };
const same = { filter: {}, sameTarget: true };
const ownDigimon = { controller: "mine", kind: ["Digimon"] };
const opponentDigimon = { controller: "opponent", kind: ["Digimon"] };
const hasTamer = { kind: "youHave", filter: { controller: "mine", kind: ["Tamer"] } };
const untilTheirTurnEnds = "untilOpponentTurnEnd";
const discard = { kind: "trash", target: { filter: { zone: "hand", controller: "mine" }, count: 1 } };

describe("reading changes that last for a stated time", () => {
  it.each<[string, object[]]>([
    [
      "This Digimon can attack this turn.",
      [{ kind: "GainKeyword", keyword: { keyword: "Rush" }, target: self, duration: "forTheTurn" }],
    ],
    [
      "1 of your Digimon may gain <Rush> and <Collision> for the turn and attack.",
      [
        {
          kind: "Modal",
          choose: 1,
          optional: true,
          options: [
            [
              { kind: "GainKeyword", keyword: { keyword: "Rush" }, target: { filter: ownDigimon, count: 1 } },
              { kind: "GainKeyword", keyword: { keyword: "Collision" }, target: same },
              { kind: "Attack", target: same, mandatory: true },
            ],
          ],
        },
      ],
    ],
    [
      "Choose 1 of your opponent's Digimon. That Digimon can't attack or block until the end of your opponent's next turn.",
      [{ kind: "Restrict", restriction: "attackOrBlock", target: { filter: opponentDigimon, count: 1 } }],
    ],
    [
      "Suspend 2 of your opponent's Digimon. Digimon suspended by this effect don't unsuspend until your opponent's turn ends.",
      [
        { kind: "Suspend", target: { filter: opponentDigimon, count: 2 } },
        { kind: "Restrict", restriction: "unsuspend", target: { ...same, count: 2 }, duration: untilTheirTurnEnds },
      ],
    ],
    [
      "1 of your opponent's Digimon gets -3000 DP until their turn ends. By trashing 1 card in your hand, it further gets -2000 DP.",
      [
        { kind: "ModifyDP", amount: -3000, duration: untilTheirTurnEnds },
        { kind: "ModifyDP", amount: -2000, target: same, duration: untilTheirTurnEnds, cost: discard, optional: true },
      ],
    ],
    [
      "For the turn, 1 of your Digimon isn't affected by your opponent's Option effects and gets +3000 DP.",
      [
        { kind: "Restrict", restriction: "beAffected", fromSourceKind: ["Option"], byOpponentEffectsOnly: true },
        { kind: "ModifyDP", amount: 3000, target: same, duration: "forTheTurn" },
      ],
    ],
    [
      "Up to 2 of your opponent's Digimon get -3000 DP for the turn.",
      [{ kind: "ModifyDP", amount: -3000, target: { filter: opponentDigimon, count: 2, upTo: true } }],
    ],
    [
      "This Digimon can't be attacked until your opponent's turn ends.",
      [{ kind: "Restrict", restriction: "cantBeAttacked", target: self, duration: untilTheirTurnEnds }],
    ],
    [
      'Until your opponent\'s turn ends, all of their Digimon gain "[On Deletion] Lose 1 memory."',
      [
        {
          kind: "GainTriggeredEffect",
          target: { filter: opponentDigimon, count: "all" },
          gainedTrigger: "onDeletionOf",
          gainedActions: [{ kind: "GainMemory", amount: -1 }],
          duration: untilTheirTurnEnds,
          includeLaterEntrants: true,
        },
      ],
    ],
  ])("%s", async (effectText, actions) => {
    expect(await readEffects(`[On Play] ${effectText}`)).toMatchObject([{ trigger: "OnPlay", actions }]);
  });
});

describe("reading changes that hold all the time", () => {
  const blocker = { kind: "keyword", keyword: { keyword: "Blocker" } };

  it.each<[string, object[]]>([
    [
      "This Digimon gains <Decoy (Red/Black)>.",
      [{ kind: "GainKeyword", keyword: { keyword: "Decoy", raw: "＜Decoy (Red/Black)＞" }, target: self }],
    ],
    ["This Digimon is also treated as red.", [{ kind: "GrantStatic", grant: "color", tokens: ["Red"], target: self }]],
    [
      "All of your Digimon can't be deleted by your opponent's effects.",
      [{ kind: "Restrict", restriction: "beDeleted", byOpponentEffectsOnly: true, target: { count: "all" } }],
    ],
    [
      "Other than this Digimon, all Digimon don't unsuspend.",
      [{ kind: "Restrict", restriction: "unsuspend", target: { filter: { excludeSelf: true }, count: "all" } }],
    ],
    [
      "While you have a Tamer, this Digimon gains <Blocker> and gets +2000 DP.",
      [
        { kind: "Aura", target: self, effect: blocker, while: hasTamer },
        { kind: "Aura", target: self, effect: { kind: "modifyDP", amount: 2000 }, while: hasTamer },
      ],
    ],
    [
      "This Digimon gains <Blocker> while it is suspended.",
      [{ kind: "Aura", target: self, effect: blocker, while: { kind: "selfIsSuspended" } }],
    ],
    [
      "While you have a Tamer, this Digimon can't leave the battle area other than by deletion.",
      [{ kind: "Replacement", event: "wouldLeavePlay", mode: "prevent", exceptDeletion: true, condition: hasTamer }],
    ],
    [
      "When this Digimon would be deleted, by trashing 1 card in your hand, prevent its deletion.",
      [{ kind: "Replacement", mode: "prevent", sourceFilter: { isSelfRef: true }, target: self, cost: discard }],
    ],
    [
      "When your Digimon would leave the battle area, by suspending this Digimon, prevent it.",
      [{ kind: "Replacement", mode: "prevent", target: { filter: ownDigimon, count: 1 }, cost: { target: self } }],
    ],
    [
      "When any of your Digimon would be deleted, by deleting this Digimon, prevent its deletion.",
      [
        {
          kind: "Replacement",
          mode: "prevent",
          sourceFilter: ownDigimon,
          target: { filter: ownDigimon, count: 1 },
          cost: { kind: "deleteOwn", target: self },
        },
      ],
    ],
  ])("%s", async (effectText, actions) => {
    expect(await readEffects(`[All Turns] ${effectText}`)).toMatchObject([{ trigger: "AllTurns", actions }]);
  });
});

describe("refusing lasting changes that the printed text does not settle", () => {
  it.each([
    "[On Play] This Digimon gains <Blocker>.",
    "[On Play] Suspend all of your opponent's Digimon. Digimon suspended by this effect can't unsuspend until the end of your opponent's turn.",
    "[On Play] Choose 1 of your Digimon. All of your other Digimon get +2000 DP for the turn.",
    "[On Play] 1 of your Digimon gains <Rush> for the turn and attacks a player.",
    "[Your Turn] This Digimon can attack without suspending.",
    "[Your Turn] This Digimon may attack a player on the turn it was played.",
    "[All Turns] This Digimon gains <Decoy>.",
    "[All Turns] This Digimon is also treated as [Agumon] or [Gabumon].",
    "[All Turns] This Digimon can't be deleted except in battle.",
    "[All Turns] All of your Digimon gain <Blocker> while they are suspended.",
    "[All Turns] While you have a Tamer, this Digimon gets +1000 DP, and all of your Digimon gain <Blocker>.",
    "[All Turns] This Digimon gets +1000 DP and all of your opponent's Digimon get -1000 DP while you have a Tamer.",
    "[All Turns] Your opponent's effects can't trash this Digimon's digivolution cards.",
    "[All Turns] When any of your Digimon would be deleted, by deleting this Digimon, prevent that deletion.",
  ])("%s", async (effectText) => {
    expect(await readEffects(effectText)).toBeUndefined();
  });
});
