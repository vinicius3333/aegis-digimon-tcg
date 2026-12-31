import { CardColor, CardKind } from "@aegis/shared/schema/enums";
import { beforeAll, describe, expect, it } from "vitest";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";
import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
import { suggestScript } from "#api/customCards/suggestion/suggestScript";
import { setupCustomScriptMatch } from "#api/engine/testkit/setupCustomScriptMatch";
import "#api/cards/index";

let index: SuggestionIndex;

beforeAll(async () => {
  index = await getSuggestionIndex();
}, 120_000);

async function readPrinted(effectText: string) {
  const { isComplete, script } = await suggestScript({ index, request: { effectText } });
  expect(isComplete).toBe(true);
  return { effectText, effects: (JSON.parse(script ?? "{}") as ScriptPiece).effects };
}

const tamer = { kind: CardKind.Tamer, level: undefined, dp: undefined };
const cub = { types: ["Tidefolk"], level: 4, colors: [CardColor.Red] };
const stranger = { types: ["Stranger"], level: 4, colors: [CardColor.Red] };

type PlayCase = {
  effectText: string;
  own?: ("keeper" | "cub" | "stranger")[];
  opponent?: ("cub" | "giant")[];
  hand?: "cub"[];
  reduction: number;
};

const needsTamer = "When this card would be played, if you have a Tamer, reduce the play cost by 3.";
const needsLevel =
  "When this card would be played, if your opponent has a level 6 or higher Digimon, reduce the cost by 4.";
const countsTidefolk =
  "When this card would be played, for each of your Digimon with the [Tidefolk] trait, reduce the play cost by 2.";
const countsOpponent = "When this card would be played, reduce the play cost by 1 for each of your opponent's Digimon.";
const trashesCard = "When this card would be played, by trashing 1 card in your hand, reduce the play cost by 3.";

describe("printed play cost reductions that have no timing", () => {
  it.each<PlayCase>([
    { effectText: needsTamer, own: ["keeper"], reduction: 3 },
    { effectText: needsTamer, own: ["cub"], reduction: 0 },
    { effectText: needsLevel, opponent: ["giant"], reduction: 4 },
    { effectText: needsLevel, own: ["cub"], opponent: ["cub"], reduction: 0 },
    { effectText: countsTidefolk, own: ["cub", "cub", "stranger"], opponent: ["cub"], reduction: 4 },
    { effectText: countsTidefolk, own: ["stranger"], reduction: 0 },
    { effectText: countsOpponent, own: ["cub"], opponent: ["cub", "giant"], reduction: 2 },
    { effectText: trashesCard, hand: ["cub"], reduction: 3 },
    { effectText: trashesCard, reduction: 0 },
  ])(
    "takes $reduction off: $effectText (own $own, opponent $opponent, hand $hand)",
    async ({ effectText, own = [], opponent = [], hand = [], reduction }) => {
      const match = setupCustomScriptMatch({
        memory: 10,
        cards: {
          source: { ...(await readPrinted(effectText)), playCost: 9 },
          keeper: tamer,
          cub,
          stranger,
          giant: { level: 6 },
        },
        board: (ids) => ({
          0: {
            battleArea: own.map((card) => ids[card]),
            hand: [{ card: ids.source, as: "play" }, ...hand.map((card) => ids[card])],
          },
          1: { battleArea: opponent.map((card) => ids[card]) },
        }),
      });
      await match.play("play");
      expect(match.state.memory).toBe(10 - 9 + reduction);
    },
  );
});

describe("a play cost reduction that the author builds by hand", () => {
  it.each([
    { own: ["keeper"] as const, reduction: 2 },
    { own: [] as const, reduction: 0 },
  ])("takes $reduction off before the cost is paid with $own on the field", async ({ own, reduction }) => {
    const action = {
      kind: "ReducePlayCost",
      payment: { kind: "automatic", condition: { kind: "youHave", filter: { controller: "mine", kind: ["Tamer"] } } },
      amount: { kind: "fixed", value: 2 },
    };
    const match = setupCustomScriptMatch({
      memory: 10,
      cards: { source: { effects: [{ trigger: "BeforePayCost", actions: [action] }], playCost: 9 }, keeper: tamer },
      board: (ids) => ({
        0: { battleArea: own.map((card) => ids[card]), hand: [{ card: ids.source, as: "play" }] },
        1: {},
      }),
    });
    await match.play("play");
    expect(match.state.memory).toBe(10 - 9 + reduction);
  });
});

type DigivolveCase = {
  effectText: string;
  base: "cub" | "stranger";
  under?: number;
  keepers?: number;
  reduction: number;
};

const fromTrait =
  "When one of your Digimon with the [Tidefolk] trait would digivolve into this card, reduce the digivolution cost by 2.";
const fromTraitWithTamer =
  "When any of your Digimon with the [Tidefolk] trait would digivolve into this card, if you have a Tamer, reduce the digivolution cost by 2.";
const countsStack =
  "When any of your Digimon would digivolve into this card, for each of its digivolution cards, reduce the digivolution cost by 1.";

describe("printed digivolution cost reductions that have no timing", () => {
  it.each<DigivolveCase>([
    { effectText: fromTrait, base: "cub", reduction: 2 },
    { effectText: fromTrait, base: "stranger", reduction: 0 },
    { effectText: fromTraitWithTamer, base: "cub", keepers: 1, reduction: 2 },
    { effectText: fromTraitWithTamer, base: "cub", reduction: 0 },
    { effectText: fromTraitWithTamer, base: "stranger", keepers: 1, reduction: 0 },
    { effectText: countsStack, base: "stranger", under: 3, reduction: 3 },
    { effectText: countsStack, base: "stranger", reduction: 0 },
  ])(
    "takes $reduction off from $base over $under cards with $keepers Tamers: $effectText",
    async ({ effectText, base, under = 0, keepers = 0, reduction }) => {
      const match = setupCustomScriptMatch({
        cards: {
          evolved: {
            ...(await readPrinted(effectText)),
            level: 5,
            evoCosts: [{ color: CardColor.Red, level: 4, memoryCost: 4 }],
          },
          keeper: tamer,
          cub,
          stranger,
          relic: { level: 3 },
        },
        board: (ids) => ({
          0: {
            battleArea: [
              { card: ids[base], as: "base", under: Array<string>(under).fill(ids.relic) },
              ...Array<string>(keepers).fill(ids.keeper),
            ],
            hand: [{ card: ids.evolved, as: "evolved" }],
          },
          1: {},
        }),
      });
      await match.ready();
      expect(
        match.engine.applyIntent(0, {
          type: "digivolve",
          permanentId: match.perm("base").permanentId,
          instanceId: match.inst("evolved").instanceId,
        }),
      ).toEqual({ ok: true });
      await match.resolve();
      expect(match.state.memory).toBe(5 - 4 + reduction);
    },
  );
});

describe("cost reductions that Aegis must not guess", () => {
  it.each([
    "When this card would be played, if this Digimon has the [Tidefolk] trait, reduce the play cost by 3.",
    "When this card would be played, by deleting this Digimon, reduce the play cost by 3.",
    "When this card would be played, if you have a Tamer, reduce the digivolution cost by 4.",
    "When this card would be played, if you have a Tamer, reduce the play cost by 4 and draw 1.",
    "When this card would be played, by trashing 1 card in your hand, reduce the play cost by 2 for each of your Tamers.",
    "When one of your Tamers would digivolve into this card, reduce the digivolution cost by 2.",
    "When one of your opponent's Digimon would digivolve into this card, reduce the digivolution cost by 2.",
    "When one of your Digimon would digivolve into this card, by trashing 1 card in your hand, reduce the digivolution cost by 2.",
  ])("leaves this sentence to the author: %s", async (effectText) => {
    expect((await suggestScript({ index, request: { effectText } })).isComplete).toBe(false);
  });
});
