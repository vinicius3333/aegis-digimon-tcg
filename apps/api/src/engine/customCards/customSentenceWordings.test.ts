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
const small = { level: 3, dp: 3000 };
const large = { level: 5, dp: 8000 };
const harbor = { types: ["Harbor"], level: 3, dp: 3000 };

describe("sentences that depend on each other, in a real match", () => {
  it.each([
    { target: "small" as const, drawn: 0 },
    { target: "large" as const, drawn: 1 },
  ])(
    "draws $drawn after a deletion that can only reach a small Digimon, against a $target one",
    async ({ target, drawn }) => {
      const source = await readCard({
        effectText:
          "[On Play] Delete 1 of your opponent's Digimon with 3000 DP or less. If no Digimon was deleted by this effect, <Draw 1>.",
      });
      const match = setupCustomScriptMatch({
        cards: { source, small, large },
        board: (ids) => ({
          0: { hand: [{ card: ids.source, as: "play" }], deck: Array<string>(3).fill(ids.small) },
          1: { battleArea: [ids[target]] },
        }),
      });
      await match.play("play");
      expect(match.state.players[0]!.deck).toHaveLength(3 - drawn);
      expect(match.state.players[1]!.battleArea).toHaveLength(drawn);
    },
  );

  it.each([
    { inHand: "harbor" as const, drawn: 1 },
    { inHand: "small" as const, drawn: 0 },
  ])("draws $drawn when the trashed card is $inHand", async ({ inHand, drawn }) => {
    const source = await readCard({
      effectText:
        "[On Play] Trash 1 card in your hand. If this effect trashed a card with the [Harbor] trait, <Draw 1>.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, harbor, small },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }, ids[inHand]], deck: Array<string>(3).fill(ids.small) },
        1: {},
      }),
    });
    await match.play("play");
    expect(match.state.players[0]!.trash).toHaveLength(1);
    expect(match.state.players[0]!.deck).toHaveLength(3 - drawn);
  });

  it.each([
    { tamers: 0, deleted: 0 },
    { tamers: 2, deleted: 2 },
    { tamers: 4, deleted: 3 },
  ])("repeats a deletion for each of $tamers Tamers against 3 Digimon", async ({ tamers, deleted }) => {
    const source = await readCard({
      effectText:
        "[On Play] For each of your Tamers, activate the effect below. ・Delete 1 of your opponent's level 3 Digimon.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, small, tamer },
      board: (ids) => ({
        0: { battleArea: Array<string>(tamers).fill(ids.tamer), hand: [{ card: ids.source, as: "play" }] },
        1: { battleArea: Array<string>(3).fill(ids.small) },
      }),
    });
    await match.play("play");
    expect(match.state.players[1]!.trash).toHaveLength(deleted);
  });

  it.each([
    { tamers: 0, activated: 1 },
    { tamers: 1, activated: 2 },
  ])("activates $activated of the listed effects with $tamers Tamers", async ({ tamers, activated }) => {
    const source = await readCard({
      effectText:
        "[On Play] Activate 1 of the effects below. If you have a Tamer, activate all of the effects below instead. ・<Draw 1>. ・Delete 1 of your opponent's level 3 Digimon.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, small, tamer },
      board: (ids) => ({
        0: {
          battleArea: Array<string>(tamers).fill(ids.tamer),
          hand: [{ card: ids.source, as: "play" }],
          deck: Array<string>(3).fill(ids.small),
        },
        1: { battleArea: [ids.small] },
      }),
      preferOptionIndex: 0,
    });
    await match.play("play");
    const [player, opponent] = match.state.players;
    expect(3 - player!.deck.length + opponent!.trash.length).toBe(activated);
  });

  it.each([
    { tamers: 0, changed: [] },
    { tamers: 1, changed: [2000] },
  ])("changes only the Digimon that $tamers Tamers let it suspend", async ({ tamers, changed }) => {
    const source = await readCard({
      effectText: "[On Play] If you have a Tamer, suspend 1 of your opponent's Digimon. It gets -1000 DP for the turn.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, small, tamer },
      board: (ids) => ({
        0: { battleArea: Array<string>(tamers).fill(ids.tamer), hand: [{ card: ids.source, as: "play" }] },
        1: { battleArea: [ids.small, ids.small] },
      }),
    });
    await match.play("play");
    const rivals = match.state.players[1]!.battleArea;
    expect(rivals.filter(({ isSuspended }) => isSuspended).map(({ currentDP }) => currentDP)).toEqual(changed);
    expect(rivals.filter(({ currentDP }) => currentDP !== 3000)).toHaveLength(changed.length);
  });

  it("deletes only the Digimon without the named keyword", async () => {
    const source = await readCard({
      effectText: "[On Play] Delete all of your opponent's Digimon without <Blocker>.",
    });
    const guard = { ...small, ...(await readCard({ effectText: "<Blocker>" })) };
    const match = setupCustomScriptMatch({
      cards: { source, small, guard },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }] },
        1: { battleArea: [ids.small, ids.guard] },
      }),
    });
    await match.play("play");
    expect(match.state.players[1]!.battleArea.map(({ topCard }) => topCard.cardId)).toEqual([match.cardIds.guard]);
  });
});
