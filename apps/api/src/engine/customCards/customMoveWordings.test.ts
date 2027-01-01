import type { SuggestCustomScriptRequest } from "@aegis/shared/customCards/CustomScriptSuggestionContracts";
import { CardKind } from "@aegis/shared/schema/enums";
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
  return { ...request, ...(JSON.parse(script ?? "{}") as ScriptPiece) };
}

const tamer = { kind: CardKind.Tamer, dp: undefined, level: undefined };
const stranger = { types: ["Stranger"], level: 4, dp: 5000 };
const titan = { types: ["Titan"], level: 7, dp: 15000 };

describe("card moves written the way players write them, in a real match", () => {
  it.each([
    { autoDeclineOptional: false, suspended: [false, false] },
    { autoDeclineOptional: true, suspended: [true, true] },
  ])(
    "unsuspends both Digimon or neither, declined $autoDeclineOptional",
    async ({ autoDeclineOptional, suspended }) => {
      const source = await readCard({
        effectText: "[On Play] 1 of your Tamers and 1 of your Digimon may unsuspend.",
      });
      const match = setupCustomScriptMatch({
        autoDeclineOptional,
        cards: { source, keeper: tamer, stranger },
        board: (ids) => ({
          0: {
            battleArea: [
              { card: ids.keeper, as: "keeper", suspended: true },
              { card: ids.stranger, as: "ally", suspended: true },
            ],
            hand: [{ card: ids.source, as: "play" }],
          },
          1: {},
        }),
      });
      await match.play("play");
      expect(["keeper", "ally"].map((alias) => match.perm(alias).isSuspended)).toEqual(suspended);
    },
  );

  it("deletes a Tamer or a small Digimon, never a Digimon above the level limit", async () => {
    const source = await readCard({
      effectText: "[On Play] Delete 1 of your opponent's Tamers or level 6 or lower Digimon.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, keeper: tamer, titan },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }] },
        1: { battleArea: [ids.titan, ids.keeper] },
      }),
    });
    await match.play("play");
    expect(match.state.players[1]!.trash.map(({ cardId }) => cardId)).toEqual([match.cardIds.keeper]);
  });

  it("places the played card only under a Digimon that does not hold the named card", async () => {
    const source = await readCard({
      effectText:
        "[On Play] Place 1 [Harbormon] from your hand under 1 of your Digimon without [Harbormon] in its digivolution cards.",
    });
    const match = setupCustomScriptMatch({
      cards: { source: { ...source, ...tamer }, harbor: { name: "Harbormon" }, stranger },
      board: (ids) => ({
        0: {
          battleArea: [
            { card: ids.stranger, as: "holder", under: [ids.harbor] },
            { card: ids.stranger, as: "empty" },
          ],
          hand: [{ card: ids.source, as: "play" }, ids.harbor],
        },
        1: {},
      }),
    });
    await match.play("play");
    expect(["holder", "empty"].map((alias) => match.perm(alias).stack.length)).toEqual([1, 1]);
  });

  it("trashes only the printed kind of card from the hand it looks at", async () => {
    const source = await readCard({
      effectText: "[On Play] Look at your opponent's hand. Then, trash 1 Digimon card from it.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, keeper: tamer, stranger },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }] },
        1: { hand: [ids.keeper, ids.stranger] },
      }),
    });
    await match.play("play");
    expect(match.state.players[1]!.trash.map(({ cardId }) => cardId)).toEqual([match.cardIds.stranger]);
  });

  it("uses its own [On Deletion] effect without being deleted", async () => {
    const source = await readCard({
      effectText: "[On Play] Activate 1 of this Digimon's [On Deletion] effects. [On Deletion] <Draw 1>.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, stranger },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }], deck: Array<string>(3).fill(ids.stranger) },
        1: {},
      }),
    });
    await match.play("play");
    const [player] = match.state.players;
    expect([player!.battleArea.length, player!.hand.length]).toEqual([1, 1]);
  });

  it("moves the opponent's Digimon under another one of theirs, and does nothing when they have one", async () => {
    const source = await readCard({
      effectText:
        "[On Play] Place 1 of your opponent's Digimon under 1 of your opponent's other Digimon as its bottom digivolution card.",
    });
    for (const [count, left] of [
      [2, 1],
      [1, 1],
    ] as const) {
      const match = setupCustomScriptMatch({
        cards: { source, stranger },
        board: (ids) => ({
          0: { hand: [{ card: ids.source, as: "play" }] },
          1: { battleArea: Array<string>(count).fill(ids.stranger) },
        }),
      });
      await match.play("play");
      const { battleArea } = match.state.players[1]!;
      expect([battleArea.length, battleArea[0]!.stack.length]).toEqual([left, count - left]);
    }
  });
});
