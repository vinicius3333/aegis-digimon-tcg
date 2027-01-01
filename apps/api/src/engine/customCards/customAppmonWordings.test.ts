import { CardKind } from "@aegis/shared/schema/enums";
import { beforeAll, describe, expect, it } from "vitest";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";
import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";
import { suggestScript } from "#api/customCards/suggestion/suggestScript";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
import { settle } from "#api/engine/testkit/harness";
import { setupCustomScriptMatch } from "#api/engine/testkit/setupCustomScriptMatch";
import "#api/cards/index";

const SOCIAMON = "BT21-043";
const GOSSIPMON = "BT21-070";
const CHARISMON = "BT21-073";

let index: SuggestionIndex;

beforeAll(async () => {
  index = await getSuggestionIndex();
}, 120_000);

async function readCard(effectText: string) {
  const { isComplete, script } = await suggestScript({ index, request: { effectText } });
  expect(isComplete).toBe(true);
  return { effectText, ...(JSON.parse(script ?? "{}") as ScriptPiece) };
}

describe("a Tamer that suspends to app fuse", () => {
  it.each([
    { answer: "accepts", autoDeclineOptional: false, top: CHARISMON, isSuspended: true },
    { answer: "declines", autoDeclineOptional: true, top: SOCIAMON, isSuspended: false },
  ])("has $top on top when its player $answer", async ({ autoDeclineOptional, top, isSuspended }) => {
    const tamer = await readCard(
      "[Your Turn] When your Digimon get linked, by suspending this Tamer, 1 of your Digimon may app fuse into a Digimon card in the hand.",
    );
    const match = setupCustomScriptMatch({
      autoDeclineOptional,
      cards: { tamer: { ...tamer, kind: CardKind.Tamer }, plain: {} },
      board: (ids) => ({
        0: {
          battleArea: [
            { card: ids.tamer, as: "tamer" },
            { card: SOCIAMON, as: "host" },
          ],
          hand: [{ card: GOSSIPMON, as: "plug" }, CHARISMON],
          deck: Array<string>(3).fill(ids.plain),
        },
      }),
    });
    await match.ready();
    expect(
      match.engine.applyIntent(0, {
        type: "linkCard",
        instanceId: match.inst("plug").instanceId,
        targetPermanentId: match.perm("host").permanentId,
      }),
    ).toEqual({ ok: true });
    await match.resolve();
    expect(match.perm("host").topCard.cardId).toBe(top);
    expect(match.perm("tamer").isSuspended).toBe(isSuspended);
  });
});

describe("a Digimon that links a card to stay in play", () => {
  it.each([
    { hand: "an Appmon", plugs: [GOSSIPMON], linked: 1, isInPlay: true },
    { hand: "no Appmon", plugs: [], linked: 0, isInPlay: false },
  ])("is in play after a deletion: $isInPlay, with $hand in hand", async ({ plugs, linked, isInPlay }) => {
    const attacker = await readCard(
      "[When Digivolving] [When Attacking] [Once Per Turn] By linking 1 [Appmon] trait Digimon card from your hand or this Digimon's digivolution cards to this Digimon without paying the cost, until your opponent's turn ends, this Digimon can't be deleted other than by battle.",
    );
    const remover = await readCard("[On Play] Delete 1 of your [Tidal Relay].");
    const match = setupCustomScriptMatch({
      cards: {
        attacker: { ...attacker, name: "Tidal Relay", types: ["Appmon"] },
        remover: { ...remover, playCost: 0 },
        tamer: { kind: CardKind.Tamer },
      },
      board: (ids) => ({
        0: {
          battleArea: [{ card: ids.attacker, as: "attacker" }],
          hand: [{ card: ids.remover, as: "remover" }, ...plugs],
        },
        1: { security: Array<string>(3).fill(ids.tamer) },
      }),
    });
    const { permanentId } = match.perm("attacker");
    const { security } = match.state.players[1]!;
    await match.ready();
    expect(
      match.engine.applyIntent(0, {
        type: "attack",
        attackerPermanentId: permanentId,
        target: { kind: "player" },
      }),
    ).toEqual({ ok: true });
    await settle(() => security.length < 3);
    await match.resolve();
    expect(match.perm("attacker").linked).toHaveLength(linked);
    await match.play("remover");
    expect(match.state.players[0]!.battleArea.some((permanent) => permanent.permanentId === permanentId)).toBe(
      isInPlay,
    );
  });
});
