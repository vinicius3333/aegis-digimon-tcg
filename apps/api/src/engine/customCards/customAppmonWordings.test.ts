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

describe("a Digimon that gains Alliance for each other Appmon", () => {
  it.each([0, 1, 2, 3])("suspends %i allies in one attack and checks as many extra cards", async (allies) => {
    const attackerCard = await readCard(
      "[Your Turn] For each of your other [Appmon] trait Digimon, this Digimon gains <Alliance>.",
    );
    const match = setupCustomScriptMatch({
      cards: {
        attacker: { ...attackerCard, types: ["Appmon"] },
        ally: { types: ["Appmon"] },
        other: { types: ["Harbor"] },
        tamer: { kind: CardKind.Tamer },
      },
      board: (ids) => ({
        0: {
          battleArea: [{ card: ids.attacker, as: "attacker" }, ...Array<string>(allies).fill(ids.ally), ids.other],
        },
        1: { security: Array<string>(5).fill(ids.tamer) },
      }),
    });
    await match.ready();
    const attacker = match.perm("attacker");
    const others = match.state.players[0]!.battleArea.filter((permanent) => permanent !== attacker);
    const { security } = match.state.players[1]!;
    const getPrompts = () => match.events.filter(({ kind }) => kind === "alliancePrompt");
    expect(
      match.engine.applyIntent(0, {
        type: "attack",
        attackerPermanentId: attacker.permanentId,
        target: { kind: "player" },
      }),
    ).toEqual({ ok: true });
    for (const [answered, ally] of others.slice(0, allies).entries()) {
      await settle(() => getPrompts().length > answered);
      expect(match.engine.applyIntent(0, { type: "respondAlliance", allyPermanentId: ally.permanentId })).toEqual({
        ok: true,
      });
    }
    await settle(() => security.length === 4 - allies);
    await match.resolve();
    expect(getPrompts()).toHaveLength(allies);
    expect(others.filter(({ isSuspended }) => isSuspended)).toHaveLength(allies);
    expect(security).toHaveLength(4 - allies);
  });
});
