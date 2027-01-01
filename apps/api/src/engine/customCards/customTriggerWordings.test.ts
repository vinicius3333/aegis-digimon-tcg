import { CardColor, CardKind, type Seat } from "@aegis/shared/schema/enums";
import { beforeAll, describe, expect, it } from "vitest";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";
import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";
import { suggestScript } from "#api/customCards/suggestion/suggestScript";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
import { advance } from "#api/engine/testkit/advance";
import { setupCustomScriptMatch } from "#api/engine/testkit/setupCustomScriptMatch";
import "#api/cards/index";

let index: SuggestionIndex;

beforeAll(async () => {
  index = await getSuggestionIndex();
}, 120_000);

async function readCard(effectText: string) {
  const { isComplete, script } = await suggestScript({ index, request: { effectText } });
  expect(isComplete).toBe(true);
  return { effectText, ...(JSON.parse(script ?? "{}") as ScriptPiece) };
}

const red = { colors: [CardColor.Red], playCost: 1 };
const tamer = { ...red, kind: CardKind.Tamer, dp: undefined, level: undefined };
const option = { ...red, kind: CardKind.Option, dp: undefined, level: undefined, effects: [] };
const harbor = { ...red, types: ["Harbor"], level: 3, dp: 3000 };
const stranger = { ...red, types: ["Stranger"], level: 4, dp: 3000 };

type Match = ReturnType<typeof setupCustomScriptMatch>;

async function startTurn(match: Match, seat: Seat): Promise<void> {
  await match.ready();
  match.state.turnSeat = seat;
  await advance(match.engine).recompute();
}

describe("triggers that no official card scripts the same way, in a real match", () => {
  it.each([
    { wording: "your opponent uses an Option card", seat: 1, drawn: 1 },
    { wording: "your opponent uses an Option card", seat: 0, drawn: 0 },
    { wording: "you use an Option card", seat: 1, drawn: 0 },
    { wording: "a player uses an Option card", seat: 1, drawn: 1 },
    { wording: "a player uses an Option card", seat: 0, drawn: 1 },
  ] as const)("draws $drawn for '$wording' when seat $seat uses one", async ({ wording, seat, drawn }) => {
    const source = await readCard(`[All Turns] When ${wording}, <Draw 1>.`);
    const match = setupCustomScriptMatch({
      cards: { source: { ...stranger, ...source }, option, stranger },
      board: (ids) => ({
        0: {
          battleArea: [ids.source],
          hand: seat === 0 ? [{ card: ids.option, as: "used" }] : [],
          deck: [ids.stranger, ids.stranger],
        },
        1: {
          battleArea: [ids.stranger],
          hand: seat === 1 ? [{ card: ids.option, as: "used" }] : [],
          deck: [ids.stranger, ids.stranger],
        },
      }),
    });
    await startTurn(match, seat);
    expect(match.engine.applyIntent(seat, { type: "playCard", instanceId: match.inst("used").instanceId })).toEqual({
      ok: true,
    });
    await match.resolve();
    expect(match.state.players.map(({ deck }) => deck.length)).toEqual([2 - drawn, 2]);
  });

  it.each([
    { played: "tamer", drawn: 1 },
    { played: "harbor", drawn: 1 },
    { played: "stranger", drawn: 0 },
  ] as const)("draws $drawn when a card of the watched trait or not is played: $played", async ({ played, drawn }) => {
    const source = await readCard("[All Turns] When any of your cards with the [Harbor] trait are played, <Draw 1>.");
    const match = setupCustomScriptMatch({
      cards: { source: { ...stranger, ...source }, tamer: { ...tamer, types: ["Harbor"] }, harbor, stranger },
      board: (ids) => ({
        0: {
          battleArea: [ids.source],
          hand: [{ card: ids[played], as: "play" }],
          deck: [ids.stranger, ids.stranger],
        },
        1: {},
      }),
    });
    await match.play("play");
    expect(match.state.players[0]!.deck).toHaveLength(2 - drawn);
  });

  it.each([
    { target: "source", drawn: 1 },
    { target: "ally", drawn: 0 },
    { target: "player", drawn: 0 },
  ] as const)("draws $drawn when the opponent attacks $target", async ({ target, drawn }) => {
    const source = await readCard("[Opponent's Turn] When this Digimon is attacked, <Draw 1>.");
    const match = setupCustomScriptMatch({
      cards: { source: { ...stranger, ...source }, stranger },
      board: (ids) => ({
        0: {
          battleArea: [
            { card: ids.source, as: "source", suspended: true },
            { card: ids.stranger, as: "ally", suspended: true },
          ],
          security: [ids.stranger],
          deck: [ids.stranger, ids.stranger],
        },
        1: { battleArea: [{ card: ids.stranger, as: "attacker" }] },
      }),
    });
    await startTurn(match, 1);
    expect(
      match.engine.applyIntent(1, {
        type: "attack",
        attackerPermanentId: match.perm("attacker").permanentId,
        target:
          target === "player" ? { kind: "player" } : { kind: "permanent", permanentId: match.perm(target).permanentId },
      }),
    ).toEqual({ ok: true });
    await advance(match.engine).finishAttack();
    await match.resolve();
    expect(match.state.players[0]!.deck).toHaveLength(2 - drawn);
  });

  it.each([
    { loser: "harbor", drawn: 1 },
    { loser: "stranger", drawn: 0 },
  ] as const)("draws $drawn when the deleted Digimon is $loser", async ({ loser, drawn }) => {
    const source = await readCard(
      "[Your Turn] When this Digimon deletes one of your opponent's [Harbor] trait Digimon in battle, <Draw 1>.",
    );
    const match = setupCustomScriptMatch({
      cards: { source: { ...stranger, dp: 9000, ...source }, harbor, stranger },
      board: (ids) => ({
        0: { battleArea: [{ card: ids.source, as: "source" }], deck: [ids.stranger, ids.stranger] },
        1: { battleArea: [{ card: ids[loser], as: "loser", suspended: true }] },
      }),
    });
    await match.ready();
    expect(
      match.engine.applyIntent(0, {
        type: "attack",
        attackerPermanentId: match.perm("source").permanentId,
        target: { kind: "permanent", permanentId: match.perm("loser").permanentId },
      }),
    ).toEqual({ ok: true });
    await advance(match.engine).finishAttack();
    await match.resolve();
    expect(match.state.players[1]!.battleArea).toHaveLength(0);
    expect(match.state.players[0]!.deck).toHaveLength(2 - drawn);
  });

  it.each([
    { attacker: "ally", wording: "one of your Digimon", ending: "", drawn: 1 },
    { attacker: "ally", wording: "one of your Digimon", ending: " and survives", drawn: 0 },
    { attacker: "source", wording: "this Digimon", ending: " and survives", drawn: 0 },
  ] as const)("draws $drawn after a trade of $wording$ending", async ({ attacker, wording, ending, drawn }) => {
    const source = await readCard(
      `[Your Turn] When ${wording} deletes one of your opponent's Digimon in battle${ending}, <Draw 1>.`,
    );
    const match = setupCustomScriptMatch({
      cards: { source: { ...stranger, ...source }, stranger },
      board: (ids) => ({
        0: {
          battleArea: [
            { card: ids.source, as: "source" },
            { card: ids.stranger, as: "ally" },
          ],
          deck: [ids.stranger, ids.stranger],
        },
        1: { battleArea: [{ card: ids.stranger, as: "loser", suspended: true }] },
      }),
    });
    await match.ready();
    expect(
      match.engine.applyIntent(0, {
        type: "attack",
        attackerPermanentId: match.perm(attacker).permanentId,
        target: { kind: "permanent", permanentId: match.perm("loser").permanentId },
      }),
    ).toEqual({ ok: true });
    await advance(match.engine).finishAttack();
    await match.resolve();
    expect(match.state.players.map(({ trash }) => trash.length)).toEqual([1, 1]);
    expect(match.state.players[0]!.deck).toHaveLength(2 - drawn);
  });

  it.each([
    { wording: "one of your Digimon", returned: "ally", drawn: 1 },
    { wording: "one of your Digimon", returned: "rival", drawn: 0 },
    { wording: "one of your opponent's Digimon", returned: "rival", drawn: 1 },
    { wording: "one of your opponent's Digimon", returned: "ally", drawn: 0 },
  ] as const)(
    "draws $drawn for '$wording' when $returned returns to the hand",
    async ({ wording, returned, drawn }) => {
      const source = await readCard(`[All Turns] When ${wording} returns to the hand, <Draw 1>.`);
      const match = setupCustomScriptMatch({
        cards: { source: { ...stranger, ...source }, stranger },
        board: (ids) => ({
          0: { battleArea: [ids.source, { card: ids.stranger, as: "ally" }], deck: [ids.stranger, ids.stranger] },
          1: { battleArea: [{ card: ids.stranger, as: "rival" }] },
        }),
      });
      await match.ready();
      await advance(match.engine).verb.returnToHand([match.perm(returned).topCard.instanceId]);
      await match.resolve();
      expect(match.state.players[0]!.deck).toHaveLength(2 - drawn);
    },
  );
});
