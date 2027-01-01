import type { SuggestCustomScriptRequest } from "@aegis/shared/customCards/CustomScriptSuggestionContracts";
import { CardColor, CardKind } from "@aegis/shared/schema/enums";
import { beforeAll, describe, expect, it } from "vitest";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";
import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";
import { suggestScript } from "#api/customCards/suggestion/suggestScript";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
import { setupCustomScriptMatch } from "#api/engine/testkit/setupCustomScriptMatch";
import "#api/cards/index";

let index: SuggestionIndex;

beforeAll(async () => {
  index = await getSuggestionIndex();
}, 120_000);

async function readCard(request: SuggestCustomScriptRequest) {
  const { isComplete, script } = await suggestScript({ index, request });
  expect(isComplete).toBe(true);
  return { ...request, playCost: 3, ...(JSON.parse(script ?? "{}") as ScriptPiece) };
}

const tamer = { kind: CardKind.Tamer, dp: undefined, level: undefined };
const small = { level: 3, dp: 3000, playCost: 2, types: ["Harbor"], colors: [CardColor.Red] };
const large = { level: 5, dp: 9000, playCost: 8 };

type Zones = { hand?: number; tamers?: number; security?: number; opponent?: ("small" | "large")[] };
type Params = Zones & { effectText: string };

async function playEffect({ effectText, hand = 0, tamers = 0, security = 0, opponent = [] }: Params) {
  const match = setupCustomScriptMatch({
    cards: { source: await readCard({ effectText }), keeper: tamer, small, large },
    board: (ids) => ({
      0: {
        hand: [{ card: ids.source, as: "play" }, ...Array<string>(hand).fill(ids.small)],
        battleArea: Array<string>(tamers).fill(ids.keeper),
        deck: Array<string>(6).fill(ids.small),
        security: Array<string>(security).fill(ids.small),
      },
      1: { battleArea: opponent.map((key) => ids[key]) },
    }),
  });
  await match.play("play");
  const [own, rival] = match.state.players;
  return {
    memory: match.state.memory,
    hand: own!.hand.length,
    security: own!.security.length,
    own: own!.battleArea.filter(({ topCard }) => topCard.cardId === match.cardIds.small).length,
    suspended: rival!.battleArea.filter(({ isSuspended }) => isSuspended).length,
    left: rival!.battleArea.map(({ topCard }) => (topCard.cardId === match.cardIds.small ? "small" : "large")),
  };
}

const gain = "[On Play] If there are 3 or more total Digimon, gain 1 memory.";
const gainFew = "[On Play] If there are 2 or fewer total Digimon, gain 1 memory.";
const gainMixed = "[On Play] If there are 3 or more total Digimon and Tamers, gain 1 memory.";
const recover =
  "[On Play] By trashing 1 card in your hand, if you have 3 or fewer security cards, <Recovery +1 (Deck)>.";
const chooseMore =
  "[On Play] Suspend 1 of your opponent's Digimon. For each of your Tamers, add 1 to the number of Digimon this effect may choose.";
const chooseTwoMore =
  "[On Play] Suspend 1 of your opponent's Digimon. If you have a Tamer, add 2 to the number of Digimon this effect may choose.";
const playEach =
  "[On Play] For each of your Tamers, you may play 1 [Harbor] trait Digimon card from your hand without paying the cost.";
const playCheaper =
  "[On Play] You may play 1 [Harbor] trait Digimon card from your hand with the play cost reduced by 1. If you have a Tamer, reduce this effect's play cost by 1.";
const levelByHand =
  "[On Play] Suspend 1 of your opponent's Digimon with a level less than or equal to the number of cards in your hand.";
const trashThenGain = "[On Play] Trash 2 cards in your hand. For each card trashed, gain 1 memory.";
const suspendThenGain =
  "[On Play] Suspend all of your opponent's Digimon. For each Digimon suspended by this effect, gain 1 memory.";
const suspendThenDraw =
  "[On Play] Suspend 2 of your opponent's Digimon. If this effect suspended 2 or more Digimon, draw 1.";

describe("conditions, counts and limits read from text, in a real match", () => {
  it.each<[Params, Partial<Awaited<ReturnType<typeof playEffect>>>]>([
    [{ effectText: gain, opponent: ["small"] }, { memory: 2 }],
    [{ effectText: gain, opponent: ["small", "large"] }, { memory: 3 }],
    [{ effectText: gainFew, opponent: ["small"] }, { memory: 3 }],
    [{ effectText: gainFew, opponent: ["small", "large"] }, { memory: 2 }],
    [{ effectText: gainMixed, tamers: 1, opponent: ["small"] }, { memory: 3 }],
    [{ effectText: gainMixed, opponent: ["small"] }, { memory: 2 }],
    [
      { effectText: recover, hand: 1, security: 3 },
      { hand: 0, security: 4 },
    ],
    [{ effectText: recover, hand: 1, security: 4 }, { security: 4 }],
    [{ effectText: recover, hand: 0, security: 3 }, { security: 3 }],
    [{ effectText: chooseMore, tamers: 0, opponent: ["small", "small", "small", "small"] }, { suspended: 1 }],
    [{ effectText: chooseMore, tamers: 2, opponent: ["small", "small", "small", "small"] }, { suspended: 3 }],
    [{ effectText: chooseTwoMore, tamers: 0, opponent: ["small", "small", "small", "small"] }, { suspended: 1 }],
    [{ effectText: chooseTwoMore, tamers: 1, opponent: ["small", "small", "small", "small"] }, { suspended: 3 }],
    [
      { effectText: playEach, hand: 3, tamers: 0 },
      { own: 0, hand: 3 },
    ],
    [
      { effectText: playEach, hand: 3, tamers: 2 },
      { own: 2, hand: 1, memory: 2 },
    ],
    [
      { effectText: playCheaper, hand: 1, tamers: 0 },
      { own: 1, memory: 1 },
    ],
    [
      { effectText: playCheaper, hand: 1, tamers: 1 },
      { own: 1, memory: 2 },
    ],
    [{ effectText: levelByHand, hand: 2, opponent: ["small"] }, { suspended: 0 }],
    [{ effectText: levelByHand, hand: 3, opponent: ["small", "large"] }, { suspended: 1 }],
    [
      { effectText: trashThenGain, hand: 1 },
      { hand: 0, memory: 3 },
    ],
    [
      { effectText: trashThenGain, hand: 3 },
      { hand: 1, memory: 4 },
    ],
    [
      { effectText: suspendThenGain, opponent: ["small", "large"] },
      { memory: 4, suspended: 2 },
    ],
    [
      { effectText: suspendThenDraw, opponent: ["small"] },
      { hand: 0, suspended: 1 },
    ],
    [
      { effectText: suspendThenDraw, opponent: ["small", "large"] },
      { hand: 1, suspended: 2 },
    ],
  ])("%j", async (params, result) => {
    expect(await playEffect(params)).toMatchObject(result);
  });

  it.each([
    { effectText: "[On Play] Delete all of your opponent's Digimon with as high or lower a level as this Digimon." },
    {
      effectText: "[On Play] Delete all of your opponent's Digimon with as high or lower a play cost as this Digimon.",
    },
  ])("compares with the played Digimon: $effectText", async ({ effectText }) => {
    expect(await playEffect({ effectText, opponent: ["small", "large"] })).toMatchObject({ left: ["large"] });
  });

  it.each([
    { limit: "", deleted: 0 },
    { limit: "[Your Turn] Add 6000 to the maximum DP of your DP-based deletion effects.", deleted: 1 },
  ])("raises the limit of every deletion effect of its owner: $limit", async ({ limit, deleted }) => {
    const source = await readCard({
      effectText: "[On Play] Delete 1 of your opponent's Digimon with 3000 DP or less.",
    });
    const helper = limit ? await readCard({ effectText: limit }) : small;
    const match = setupCustomScriptMatch({
      cards: { source, helper, large },
      board: (ids) => ({
        0: { battleArea: [ids.helper], hand: [{ card: ids.source, as: "play" }] },
        1: { battleArea: [ids.large] },
      }),
    });
    await match.play("play");
    expect(match.state.players[1]!.trash).toHaveLength(deleted);
  });
});
