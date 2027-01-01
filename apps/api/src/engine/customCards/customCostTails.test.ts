import type { SuggestCustomScriptRequest } from "@aegis/shared/customCards/CustomScriptSuggestionContracts";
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

const spare = { name: "Spare Reef", level: 3, dp: 1000 };
const helper = { name: "Helper Reef", level: 4, dp: 5000 };
const weak = { name: "Weak Gull", level: 3, dp: 2000 };
const strong = { name: "Strong Gull", level: 6, dp: 9000 };

describe("what a paid cost leads to, in a real match", () => {
  it.each([
    { rivals: 1, autoDeclineOptional: false, paid: 1, deleted: 1, recovered: 0 },
    { rivals: 0, autoDeclineOptional: false, paid: 1, deleted: 0, recovered: 1 },
    { rivals: 1, autoDeclineOptional: true, paid: 0, deleted: 0, recovered: 0 },
  ])(
    "recovers $recovered after the opponent is offered $rivals Digimon, declined $autoDeclineOptional",
    async ({ rivals, autoDeclineOptional, paid, deleted, recovered }) => {
      const source = await readCard({
        effectText:
          "[On Play] By trashing 1 card in your hand, your opponent may delete 1 of their Digimon. If this effect didn't delete, <Recovery +1 (Deck)>.",
      });
      const match = setupCustomScriptMatch({
        autoDeclineOptional,
        cards: { source, spare, weak },
        board: (ids) => ({
          0: { hand: [{ card: ids.source, as: "play" }, ids.spare], deck: [ids.spare, ids.spare] },
          1: { battleArea: Array<string>(rivals).fill(ids.weak) },
        }),
      });
      await match.play("play");
      const [player, opponent] = match.state.players;
      expect(player!.trash).toHaveLength(paid);
      expect(opponent!.trash).toHaveLength(deleted);
      expect(player!.security).toHaveLength(recovered);
      expect(match.decisions.filter(({ seat, req }) => seat === 1 && req.kind === "optional")).toHaveLength(deleted);
    },
  );

  it.each([
    { security: 1, recovered: 0 },
    { security: 0, recovered: 1 },
  ])("recovers $recovered after the opponent may trash from $security security", async ({ security, recovered }) => {
    const source = await readCard({
      effectText:
        "[On Play] By trashing 1 card in your hand, your opponent may trash their top security card. If this effect didn't trash, <Recovery +1 (Deck)>.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, spare },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }, ids.spare], deck: [ids.spare, ids.spare] },
        1: { security: Array<string>(security).fill(ids.spare) },
      }),
    });
    await match.play("play");
    const [player, opponent] = match.state.players;
    expect(player!.trash).toHaveLength(1);
    expect(opponent!.trash).toHaveLength(security);
    expect(player!.security).toHaveLength(recovered);
  });

  it.each([
    { preferOptionIndex: 0, own: ["source"], deleted: "strong" },
    { preferOptionIndex: 1, own: ["helper", "source"], deleted: "weak" },
  ] as const)("deletes the $deleted Digimon with choice $preferOptionIndex", async (choice) => {
    const source = await readCard({
      effectText:
        "[On Play] Delete 1 of your opponent's level 3 Digimon. By deleting 1 of your other Digimon, delete 1 of your opponent's level 6 Digimon instead.",
    });
    const match = setupCustomScriptMatch({
      preferOptionIndex: choice.preferOptionIndex,
      cards: { source, helper, weak, strong },
      board: (ids) => ({
        0: { battleArea: [ids.helper], hand: [{ card: ids.source, as: "play" }] },
        1: { battleArea: [ids.weak, ids.strong] },
      }),
    });
    await match.play("play");
    const [player, opponent] = match.state.players;
    expect(player!.battleArea.map(({ topCard }) => topCard.cardId)).toEqual(
      choice.own.map((key) => match.cardIds[key]),
    );
    expect(opponent!.trash.map(({ cardId }) => cardId)).toEqual([match.cardIds[choice.deleted]]);
  });

  it.each([
    "By placing 1 card in your hand as the bottom digivolution card of 1 of your other Digimon, delete 1 of your opponent's Digimon with as much or less DP as that Digimon.",
    "By suspending 1 of your other Digimon, delete 1 of your opponent's Digimon with as much or less DP as the suspended Digimon.",
  ])("compares with the Digimon that the cost chose: %s", async (effectText) => {
    const source = await readCard({ effectText: `[On Play] ${effectText}` });
    const match = setupCustomScriptMatch({
      cards: { source: { ...source, dp: 15_000 }, helper, spare, weak, strong },
      board: (ids) => ({
        0: { battleArea: [ids.helper], hand: [{ card: ids.source, as: "play" }, ids.spare] },
        1: { battleArea: [ids.strong, ids.weak] },
      }),
    });
    await match.play("play");
    expect(match.state.players[1]!.trash.map(({ cardId }) => cardId)).toEqual([match.cardIds.weak]);
  });

  it("spares the Digimon whose name the sentence leaves out", async () => {
    const source = await readCard({
      effectText: "[On Play] Delete all of your opponent's Digimon without [Weak] in their names.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, weak, strong },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }] },
        1: { battleArea: [ids.weak, ids.strong] },
      }),
    });
    await match.play("play");
    expect(match.state.players[1]!.trash.map(({ cardId }) => cardId)).toEqual([match.cardIds.strong]);
  });

  it("pays nothing back when no Digimon is weak enough", async () => {
    const source = await readCard({
      effectText:
        "[On Play] By suspending 1 of your other Digimon, delete 1 of your opponent's Digimon with as much or less DP as the suspended Digimon.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, helper, strong },
      board: (ids) => ({
        0: { battleArea: [{ card: ids.helper, as: "helper" }], hand: [{ card: ids.source, as: "play" }] },
        1: { battleArea: [ids.strong] },
      }),
    });
    await match.play("play");
    expect(match.perm("helper").isSuspended).toBe(true);
    expect(match.state.players[1]!.battleArea).toHaveLength(1);
  });
});
