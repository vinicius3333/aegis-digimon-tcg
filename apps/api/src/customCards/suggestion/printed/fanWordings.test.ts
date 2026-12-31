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

async function readActions(effectText: string): Promise<unknown> {
  const { isComplete, script } = await suggestScript({ index, request: { effectText } });
  if (!isComplete || script === null) {
    return undefined;
  }
  const { effects } = JSON.parse(script) as ScriptPiece;
  return JSON.parse(JSON.stringify(effects[0]?.actions, (key, value: unknown) => (key === "raw" ? undefined : value)));
}

const self = { filter: { isSelfRef: true }, count: 1, isSelf: true };
const opponentDigimon = { filter: { controller: "opponent", kind: ["Digimon"] }, count: 1 };
const draw = { kind: "Draw", controller: "mine", amount: 1 };
const gain = { kind: "GainMemory", amount: 1 };

describe("reading the words fans use", () => {
  it.each([
    ["Bounce 1 of your opponent's Digimon.", [{ kind: "Return", target: opponentDigimon, to: "hand" }]],
    [
      "Your opponent chooses 1 of their Digimon and deletes it.",
      [{ kind: "Delete", target: { ...opponentDigimon, chooser: "opponent" } }],
    ],
    [
      "Until your next turn starts, 1 of your opponent's Digimon loses 3000 DP.",
      [{ kind: "ModifyDP", target: opponentDigimon, amount: -3000, duration: "untilOpponentTurnEnd" }],
    ],
    ["Choose one: draw 1 card, or gain 1 memory.", [{ kind: "Modal", choose: 1, options: [[draw], [gain]] }]],
    [
      "Choose one: draw 1 card, gain 1 memory, or delete 1 of your opponent's Digimon.",
      [{ kind: "Modal", choose: 1, options: [[draw], [gain], [{ kind: "Delete", target: opponentDigimon }]] }],
    ],
    [
      "If this card was played by an effect, gain 1 memory.",
      [{ ...gain, condition: { kind: "triggerEnteredByEffect" } }],
    ],
    ["If it isn't your turn, gain 1 memory.", [{ ...gain, condition: { kind: "isOpponentsTurn" } }]],
    [
      "If your opponent has more than 2 Digimon, <Draw 1>.",
      [{ ...draw, condition: { kind: "opponentHas", filter: opponentDigimon.filter, count: 3 } }],
    ],
    [
      "If your opponent has more memory than 2, gain 1 memory.",
      [{ ...gain, condition: { kind: "memoryAtLeast", controller: "opponent", value: 3 } }],
    ],
    ["Choose one: <Draw 1>; or gain 1 memory.", [{ kind: "Modal", choose: 1, options: [[draw], [gain]] }]],
    [
      "If you have 7 or more cards in your hand, gain 1 memory. Otherwise, <Draw 1>.",
      [
        {
          kind: "ConditionalBranch",
          condition: { kind: "zoneCount", seat: "mine", zone: "hand", op: "gte", value: 7 },
          ifTrue: [gain],
          ifFalse: [draw],
        },
      ],
    ],
    [
      "If your opponent has 6 or more cards in their hand, they trash 2 cards from it.",
      [
        {
          kind: "Trash",
          target: { filter: { controller: "opponent", zone: "hand" }, count: 2 },
          chooser: "opponent",
          condition: { kind: "zoneCount", seat: "opponent", zone: "hand", op: "gte", value: 6 },
        },
      ],
    ],
    [
      "Trash 1 digivolution card from each of your opponent's Digimon.",
      [
        {
          kind: "TrashDigivolution",
          target: { filter: { ...opponentDigimon.filter, digivolutionCards: "hasAny" }, count: "all" },
          amount: 1,
          fromTop: false,
        },
      ],
    ],
    [
      "If you have a Digimon with the [Harbor] trait or a [Harbor] trait Tamer, gain 1 memory.",
      [
        {
          ...gain,
          condition: {
            kind: "youHave",
            filter: {
              controller: "mine",
              kind: ["Digimon", "Tamer"],
              nameOrTrait: [{ match: "trait", tokens: ["Harbor"] }],
            },
          },
        },
      ],
    ],
    [
      "This Digimon can attack your opponent's unsuspended Digimon this turn.",
      [{ kind: "GrantCanAttackUnsuspended", target: self, duration: "forTheTurn" }],
    ],
    [
      "Choose 1 of your opponent's Digimon and delete all of their other Digimon.",
      [
        { kind: "SelectBind", target: { ...opponentDigimon, bindAs: "chosenDigimon" } },
        {
          kind: "Delete",
          target: { filter: { ...opponentDigimon.filter, excludeSelectionRef: "chosenDigimon" }, count: "all" },
        },
      ],
    ],
  ])("%s", async (text, actions) => {
    expect(await readActions(`[On Play] ${text}`)).toEqual(actions);
  });

  it.each([
    "When a card is linked to this Digimon",
    "When you link a card to this Digimon",
    "When this Digimon is linked",
  ])("%s", async (event) => {
    expect(await readActions(`[Your Turn] ${event}, gain 1 memory.`)).toEqual([
      { kind: "SubTrigger", event: "whenLinked", sourceFilter: { isSelfRef: true }, actions: [gain] },
    ]);
  });

  it("sends a redirected attack to the Digimon that suspended, not to the attacker", async () => {
    const actions = await readActions(
      "[Opponent's Turn] When an opponent's Digimon attacks, you may suspend this Digimon to redirect the attack to it.",
    );
    expect(actions).toMatchObject([
      { event: "whenOpponentAttacks", actions: [{ kind: "RedirectAttack", target: self, optional: true }] },
    ]);
  });

  it("trashes the top stacked card to stay in the battle area", async () => {
    const actions = await readActions(
      "[All Turns] When this Digimon would leave the battle area other than by your own effects, by trashing its top stacked card, prevent it from leaving.",
    );
    expect(actions).toMatchObject([
      {
        kind: "Replacement",
        mode: "prevent",
        leaveCause: "otherThanYourEffect",
        cost: { kind: "trash", target: { isSelf: true, topCardOnly: true } },
      },
    ]);
  });

  it("lets the player order the cards placed under the Digimon", async () => {
    const actions = await readActions(
      "[On Play] You may place up to 3 Digimon cards from your trash under this Digimon in any order.",
    );
    expect(actions).toMatchObject([
      { kind: "PlaceUnder", target: { count: 3, upTo: true }, position: "bottom", order: "any", optional: true },
    ]);
  });

  it.each(["until the end of the attack", "for the attack", "during this attack"])(
    "keeps a change %s only when the Digimon attacks",
    async (duration) => {
      const change = `This Digimon gets +3000 DP ${duration}.`;
      expect(await readActions(`[When Attacking] ${change}`)).toEqual([
        { kind: "ModifyDP", target: self, amount: 3000, duration: "forTheAttack" },
      ]);
      expect(await readActions(`[On Play] ${change}`)).toBeUndefined();
    },
  );

  it("attacks with another Digimon for the cost of suspending the Tamer", async () => {
    const actions = await readActions(
      "[End of Your Turn] You may suspend this Tamer to have 1 of your Digimon attack.",
    );
    expect(actions).toMatchObject([
      { kind: "Attack", target: { count: 1 }, cost: { kind: "suspend", target: self }, optional: true },
    ]);
  });

  it("watches one digivolution card trashed by an effect", async () => {
    const actions = await readActions(
      "[All Turns] When an effect trashes one of this Digimon's digivolution cards, gain 1 memory.",
    );
    expect(actions).toEqual([
      {
        kind: "SubTrigger",
        event: "whenDigivolutionTrashed",
        sourceFilter: { isSelfRef: true, byEffect: true },
        actions: [gain],
      },
    ]);
  });

  it("keeps the chosen Digimon as the target of a second change counted on this Digimon", async () => {
    const actions = await readActions(
      "[On Play] 1 of your opponent's Digimon gets -3000 DP until their turn ends. It further gets -2000 DP for each of this Digimon's digivolution cards.",
    );
    expect(actions).toMatchObject([
      { kind: "ModifyDP", target: opponentDigimon, amount: -3000 },
      { kind: "ModifyDP", target: { sameTarget: true }, amount: -2000, scaling: { unit: "digivolutionCards" } },
    ]);
  });

  it("stops the opponent's plays by effects while the Digimon is suspended", async () => {
    const actions = await readActions(
      "[All Turns] While this Digimon is suspended, your opponent can't play Digimon by effects.",
    );
    expect(actions).toMatchObject([
      { kind: "RestrictPlay", seat: "opponent", byEffectOnly: true, condition: { kind: "selfIsSuspended" } },
    ]);
  });

  it.each([
    'This Digimon gains "[End of Attack] Unsuspend this Digimon." for the turn.',
    "If you have a Tamer, you may delete 1 of your opponent's Digimon. Otherwise, <Draw 1>.",
    "If you do, <Draw 1>. Otherwise, gain 1 memory.",
    "Choose one: suspend 1 Digimon or Tamer, or gain 1 memory.",
    "This Digimon can't be blocked by Digimon with 5000 DP or less this turn.",
    "Look at the top 5 cards of your deck, add 1 Tamer card from among them to your hand, then put the rest on the bottom of your deck in any order.",
    "Look at your security stack.",
    "Play 1 [Little Flame] Token. (Digimon/Red/3000 DP/<Rush>)",
  ])("leaves for the author: %s", async (text) => {
    expect(await readActions(`[On Play] ${text}`)).toBeUndefined();
  });
});
