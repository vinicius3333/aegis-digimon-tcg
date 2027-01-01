import type { SuggestCustomScriptRequest } from "@aegis/shared/customCards/CustomScriptSuggestionContracts";
import { CardColor, CardKind } from "@aegis/shared/schema/enums";
import { beforeAll, describe, expect, it } from "vitest";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";
import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";
import { suggestScript } from "#api/customCards/suggestion/suggestScript";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
import { settle } from "#api/engine/testkit/harness";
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

const dual = {
  optionName: "Harbor Crash",
  optionEffectText: "[Main] ＜Draw 1＞.",
  optionColors: [CardColor.Blue],
  effects: [{ trigger: "Main", actions: [{ kind: "Draw", controller: "mine", amount: 1 }] }],
};

describe("an inherited effect that activates the Option side of the top card", () => {
  it.each([
    { top: "dual" as const, drawn: 1 },
    { top: "plain" as const, drawn: 0 },
  ])("draws $drawn with a $top card on top", async ({ top, drawn }) => {
    const source = await readCard({
      inheritedEffectText:
        "[When Attacking] [Once Per Turn] You may activate 1 [Main] effect on this top stacked card's Option side.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, dual, plain: {}, tamer: { kind: CardKind.Tamer } },
      board: (ids) => ({
        0: {
          battleArea: [{ card: ids[top], as: "attacker", under: [ids.source] }],
          deck: Array<string>(3).fill(ids.plain),
        },
        1: { security: Array<string>(3).fill(ids.tamer) },
      }),
    });
    const { security } = match.state.players[1]!;
    await match.ready();
    expect(
      match.engine.applyIntent(0, {
        type: "attack",
        attackerPermanentId: match.perm("attacker").permanentId,
        target: { kind: "player" },
      }),
    ).toEqual({ ok: true });
    await settle(() => security.length < 3);
    await match.resolve();
    expect(match.state.players[0]!.deck).toHaveLength(3 - drawn);
  });
});
