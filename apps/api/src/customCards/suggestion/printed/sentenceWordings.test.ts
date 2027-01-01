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

async function readEffects(request: SuggestCustomScriptRequest): Promise<unknown> {
  const { isComplete, script } = await suggestScript({ index, request });
  const effects = isComplete && script !== null ? (JSON.parse(script) as ScriptPiece).effects : null;
  return JSON.parse(JSON.stringify(effects, (key, value: unknown) => (key === "raw" ? undefined : value)));
}

const self = { filter: { isSelfRef: true }, count: 1, isSelf: true };
const opponentDigimon = { controller: "opponent", kind: ["Digimon"] };
const ownTamers = { controller: "mine", kind: ["Tamer"] };
const harbor = { nameOrTrait: [{ match: "trait", tokens: ["Harbor"] }] };
const draw = { kind: "Draw", controller: "mine", amount: 1 };
const gain = { kind: "GainMemory", amount: 1 };
const deleteLevelThree = { kind: "Delete", target: { filter: { ...opponentDigimon, levels: [3] }, count: 1 } };

describe("reading loose spelling as the printed wording", () => {
  it.each([
    ["Destroy two of your opponents Digimon.", "Delete 2 of your opponent's Digimon."],
    [
      "Send 1 of your opponent's Digimon to the bottom of the deck.",
      "Return 1 of your opponent's Digimon to the bottom of the deck.",
    ],
    [
      "1 of your opponent's Digimon loses 3000 DP for the turn.",
      "1 of your opponent's Digimon gets -3000 DP for the turn.",
    ],
    [
      "You may play 1 level 3 Digimon card from your trash for free.",
      "You may play 1 level 3 Digimon card from your trash without paying the cost.",
    ],
    ["De-Digivolve 2 1 of your opponent's Digimon.", "<De-Digivolve 2> 1 of your opponent's Digimon."],
    ["<De-Digivolve2> 1 of your opponent's Digimon.", "<De-Digivolve 2> 1 of your opponent's Digimon."],
    ["If you have a Tamer, recover 1 card.", "If you have a Tamer, <Recovery +1 (Deck)>."],
    [
      "By trash 1 card in your hand, delete 1 of your opponent's level 3 Digimon.",
      "By trashing 1 card in your hand, delete 1 of your opponent's level 3 Digimon.",
    ],
    ["If its your turn, gain 1 memory.", "If it's your turn, gain 1 memory."],
    ["If you have a Tamer,. <Draw 1>", "If you have a Tamer, <Draw 1>."],
    ["Gain 1 memory if you have a Tamer.", "If you have a Tamer, gain 1 memory."],
    [
      "Delete 1 of your opponent's level 4 or lower Digimon by suspending this Digimon.",
      "By suspending this Digimon, delete 1 of your opponent's level 4 or lower Digimon.",
    ],
    [
      "Suspend 1 of your opponent's Digimon and it can't unsuspend until their turn ends.",
      "Suspend 1 of your opponent's Digimon. It can't unsuspend until their turn ends.",
    ],
    [
      "Reveal the top 4 cards of your deck, add 1 [Harbor] trait card to your hand and put the rest at the bottom of your deck.",
      "Reveal the top 4 cards of your deck. Add 1 [Harbor] trait card among them to the hand. Return the rest to the bottom of the deck.",
    ],
    [
      "You may play 1 [Reptile] or [Dragonkin] Digimon card from your hand without paying the cost.",
      "You may play 1 [Reptile] or [Dragonkin] trait Digimon card from your hand without paying the cost.",
    ],
  ])("%s", async (loose, printed) => {
    const effects = await readEffects({ effectText: `[On Play] ${printed}` });
    expect(effects).toMatchObject([{ trigger: "OnPlay" }]);
    expect(await readEffects({ effectText: `[On Play] ${loose}` })).toEqual(effects);
  });
});

describe("reading the looks of a card", () => {
  it.each([
    ["Digimon with the fewest digivolution cards", { superlative: "lowestDigivolutionCards" }],
    ["Digimon without digivolution cards", { digivolutionCards: "none" }],
    ["Digimon without <Blocker>", { excludeKeywords: ["Blocker"] }],
    ["Digimon without the [Harbor] trait", { excludeNameOrTrait: harbor.nameOrTrait }],
    ["Digimon that's red or purple", { colors: ["Purple", "Red"] }],
    ["multicolored Digimon", { colorCountMin: 2 }],
    [
      "Digimon that's level 6 or has the [Harbor] trait",
      {
        or: [
          { kind: ["Digimon"], levels: [6] },
          { kind: ["Digimon"], ...harbor },
        ],
      },
    ],
    ["Tamers or level 6 or lower Digimon", { or: [{ kind: ["Tamer"] }, { levelComparison: { op: "lte", value: 6 } }] }],
  ])("%s", async (cards, filter) => {
    expect(await readEffects({ effectText: `[On Play] Delete 1 of your opponent's ${cards}.` })).toMatchObject([
      { actions: [{ kind: "Delete", target: { filter: { controller: "opponent", ...filter }, count: 1 } }] },
    ]);
  });
});

describe("offering what the author probably meant", () => {
  const perTamer =
    "[Your Turn] [Once Per Turn] When security stacks are removed from, 1 of your opponent's Digimon gets -3000 DP";
  it.each([
    [
      "a change without a duration",
      `${perTamer} for each of your [Xros Heart] trait Tamers.`,
      [
        `${perTamer} for the turn for each of your [Xros Heart] trait Tamers.`,
        `${perTamer} until your opponent's turn ends for each of your [Xros Heart] trait Tamers.`,
      ],
    ],
    [
      "a duration without its first word",
      "[On Play] 1 of your Digimon gains ＜Rush＞ the turn.",
      [
        "[On Play] 1 of your Digimon gains ＜Rush＞ for the turn.",
        "[On Play] 1 of your Digimon gains ＜Rush＞ until your opponent's turn ends.",
      ],
    ],
    [
      "a misspelled word",
      "[On Play] Delte 1 of your opponent's level 3 Digimon.",
      ["[On Play] Delete 1 of your opponent's level 3 Digimon."],
    ],
    [
      "a security card without an owner",
      "[When Attacking] Trash the top security card.",
      ["[When Attacking] Trash your top security card.", "[When Attacking] Trash your opponent's top security card."],
    ],
    [
      "a missing word, with the author's own name and number",
      "[Main] [Once Per Turn] You may play or use 1 card with [Sukamon] its text or the [UKN] trait from your hand with the cost reduced by 4.",
      [
        "[Main] [Once Per Turn] You may play or use 1 card with [Sukamon] in its text or the [UKN] trait from your hand with the cost reduced by 4.",
      ],
    ],
    [
      "nothing that adds an effect",
      "[Your Turn] When your Digimon get linked, by suspending this Tamer, 1 of your Digimon may app fuse into 2 Digimon cards in the hand.",
      undefined,
    ],
    [
      "nothing that changes the player who chooses",
      "[On Play] Your opponent may delete 1 of your level 3 Digimon.",
      undefined,
    ],
    [
      "nothing that reads a cost as DP",
      "[On Play] Delete 1 of your opponent's Digimon that cost 4 or less.",
      undefined,
    ],
    ["nothing for a rule the game does not have", "[On Play] Dance, then this Digimon gets +1000 DP.", undefined],
    ["nothing for a sentence that is read", "[On Play] 1 of your Digimon gains ＜Rush＞ for the turn.", undefined],
  ])("%s", async (_, effectText, intendedTexts) => {
    const { clauses } = await suggestScript({ index, request: { effectText } });
    expect(clauses.map((clause) => clause.intendedTexts)).toEqual([intendedTexts]);
  });

  it("offers only sentences that are read", async () => {
    const { clauses } = await suggestScript({
      index,
      request: {
        effectText: "[All Turns] When this Digimon suspends, suspend 1 of your opponents as high level Digimon.",
      },
    });
    for (const effectText of clauses.flatMap((clause) => clause.intendedTexts ?? [])) {
      expect((await suggestScript({ index, request: { effectText } })).isComplete).toBe(true);
    }
  });
});

describe("leaving a sentence unread when its words can mean another card", () => {
  it.each([
    "[On Play] Suspend 1 of your opponent's Digimon. Then, delete the rest of your opponent's Digimon.",
    "[On Play] By trashing 1 card with the [Harbor] trait from this Digimon's digivolution cards, activate 1 of its [On Play] effects.",
    "[On Play] By placing 1 [Greymon] from your hand in this Digimon's digivolution cards, activate 1 of its [On Play] effects.",
  ])("%s", async (effectText) => {
    expect((await suggestScript({ index, request: { effectText } })).isComplete).toBe(false);
  });
});

describe("reading sentences that depend on each other", () => {
  it.each([
    [
      "Delete 1 of your opponent's level 3 Digimon. If this effect didn't delete, <Draw 1>.",
      [deleteLevelThree, { ...draw, condition: { kind: "ifThisEffectDidNotDelete" } }],
    ],
    [
      "If you have a Tamer, gain 1 memory, then <Draw 1>.",
      [{ kind: "ConditionalBranch", condition: { kind: "youHave", filter: ownTamers }, ifTrue: [gain, draw] }],
    ],
    [
      "Delete 1 of your opponent's level 3 Digimon. If this effect didn't delete, gain 1 memory, then <Draw 1>.",
      [
        deleteLevelThree,
        { kind: "ConditionalBranch", condition: { kind: "ifThisEffectDidNotDelete" }, ifTrue: [gain, draw] },
      ],
    ],
    [
      "This Digimon gets +2000 DP for the turn and gain 1 memory.",
      [{ kind: "ModifyDP", target: self, amount: 2000, duration: "forTheTurn" }, gain],
    ],
    [
      "You may suspend 1 of your opponent's Digimon. If you do, gain 1 memory.",
      [
        { kind: "Suspend", optional: true },
        { ...gain, condition: { kind: "ifThisEffectActed" } },
      ],
    ],
    [
      "If you have a Tamer, suspend 1 of your opponent's Digimon. It gets -1000 DP for the turn. Then, <Draw 1>.",
      [
        {
          kind: "ConditionalBranch",
          condition: { kind: "youHave", filter: ownTamers },
          ifTrue: [{ kind: "Suspend" }, { kind: "ModifyDP", target: { sameTarget: true }, amount: -1000 }],
        },
        draw,
      ],
    ],
    [
      "Trash 1 card in your hand. If this effect trashed a card with the [Harbor] trait, <Draw 1>.",
      [
        { kind: "Trash", bindResultAs: "trashedCard" },
        { ...draw, condition: { kind: "bindingContains", ref: "trashedCard", filter: harbor } },
      ],
    ],
    [
      "Activate the effect below twice. ・Delete 1 of your opponent's level 3 Digimon.",
      [deleteLevelThree, deleteLevelThree],
    ],
    [
      "Activate the effect below 3 times. ・Delete 1 of your opponent's level 3 Digimon.",
      [{ kind: "RepeatPerCount", times: 3, action: deleteLevelThree }],
    ],
    [
      "For each of your Tamers, activate the effect below. ・Delete 1 of your opponent's level 3 Digimon.",
      [
        {
          kind: "RepeatPerCount",
          countSource: "youHave",
          countScaling: { filter: ownTamers },
          action: deleteLevelThree,
        },
      ],
    ],
    [
      "Activate 1 of the effects below. If you have a Tamer, activate all of the effects below instead. ・<Draw 1>. ・Gain 1 memory.",
      [
        {
          kind: "Modal",
          choose: 1,
          options: [[draw], [gain]],
          chooseAll: { condition: { kind: "youHave", filter: ownTamers } },
        },
      ],
    ],
  ])("%s", async (sentences, actions) => {
    expect(await readEffects({ effectText: `[On Play] ${sentences}` })).toMatchObject([{ actions }]);
  });

  it("pays a Digi-Burst with this Digimon's own digivolution cards", async () => {
    const effectText = "[When Digivolving] <Digi-Burst 2> Gain 1 memory.";
    expect(await readEffects({ effectText })).toMatchObject([
      {
        keywords: [{ keyword: "DigiBurst", amount: 2 }],
        actions: [
          {
            ...gain,
            cost: { kind: "trash", target: { filter: { isSelfRef: true, zone: "digivolutionCards" }, count: 2 } },
            optional: true,
          },
        ],
      },
    ]);
  });

  it("waits for the end of the security battle", async () => {
    const securityEffectText = "[Security] At the end of the battle, play this card without paying the cost.";
    expect(await readEffects({ securityEffectText })).toMatchObject([
      {
        trigger: "Security",
        actions: [
          {
            event: "whenSecurityBattleEnded",
            once: true,
            actions: [{ kind: "PlayWithoutCost", target: self, from: ["trash"], payCost: false }],
          },
        ],
      },
    ]);
  });
});

describe("leaving a sentence to its author when its wording is unclear", () => {
  it.each([
    "Delete 1 of your opponent's Digimon. If no level 3 Digimon was deleted by this effect, <Draw 1>.",
    "If no Digimon was deleted by this effect, <Draw 1>.",
    "Gain 1 memory. If this effect didn't delete, <Draw 1>.",
    "Suspend 1 of your opponent's Digimon and gain 1 memory if you have a Tamer.",
    "Delete 1 of your opponent's Digimon or trash 1 card in your hand by suspending this Digimon.",
    "Gain 1 memory only if you have a Tamer.",
    "If you have a Tamer, gain 1 memory. It gets +1000 DP for the turn.",
    "If you have a Tamer, suspend 1 of your opponent's Digimon. <Draw 1>.",
    "Recover this Digimon.",
    "<De-Digivolve 1> 1 of your opponent's Digimon. (Trash up to 4 cards from the top. You can't trash past level 5 cards.)",
    "De-digivolve 1 of your opponent's Digimon.",
    "Delete 1 of your opponent's [Agumon] Digimon.",
    "Delete 1 of your opponent's Digimon that's soaked.",
    "Activate the effect below 20 times. ・<Draw 1>.",
  ])("%s", async (sentence) => {
    expect(await readEffects({ effectText: `[On Play] ${sentence}` })).toBeNull();
  });

  it("gives up quickly on a long sentence without an end", async () => {
    const effectText = `[On Play] Delete ${Array<string>(50).fill("your a by trashing").join(" ")}`;
    const start = performance.now();
    expect(await readEffects({ effectText })).toBeNull();
    expect(performance.now() - start).toBeLessThan(2000);
  });
});

describe("reading amounts that depend on what the player chose", () => {
  const paidCards = { unit: "cards", usePaidCount: true };
  const costUpToFour = { kind: "trash", target: { filter: { zone: "hand" }, count: 4, upTo: true } };
  const trashDeck = { kind: "TrashTopDeck", upTo: true };

  it.each([
    ["Trash up to 3 cards from the top of your deck.", { ...trashDeck, controller: "mine", amount: 3 }],
    [
      "You may trash up to 2 cards from the top of your opponent's deck.",
      { ...trashDeck, controller: "opponent", amount: 2, optional: true },
    ],
    [
      "By trashing up to 4 cards in your hand, for each card trashed by this effect, <Draw 1>.",
      { ...draw, scaling: { ...paidCards, per: 1 }, cost: costUpToFour },
    ],
    [
      "By trashing up to 4 cards in your hand, for every 2 cards trashed by this effect, <Draw 1>.",
      { ...draw, scaling: { ...paidCards, per: 2 }, cost: costUpToFour },
    ],
    [
      "<Draw 1> for every 2 digivolution cards under your Digimon.",
      { ...draw, scaling: { per: 2, unit: "digivolutionCardsOfAllFiltered", filter: { controller: "mine" } } },
    ],
  ])("%s", async (sentence, action) => {
    expect(await readEffects({ effectText: `[On Play] ${sentence}` })).toMatchObject([{ actions: [action] }]);
  });
});
