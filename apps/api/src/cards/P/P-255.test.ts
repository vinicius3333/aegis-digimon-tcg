import { describe, expect, it } from "vitest";
import { getCardDefinition } from "@aegis/shared";
import { runtimeCompiledCard } from "#api/engine/effects/interpreter";
import { advance } from "#api/engine/testkit/advance";
import { assertNoLoudGap, settle, setupEngine, type EngineSetup, type SeatSpec } from "#api/engine/testkit/harness";
import { observe } from "#api/engine/testkit/observe";
import "../index.js";

const cardId = "P-255";
const omnimon = "BT1-084";
const expensiveOmnimon = "BT5-086";
const omnimonTextCost5 = "BT5-024";
const royalKnight = "BT2-020";
const plainLevel4 = "ST1-05";
const kingDrasil = "BT23-072";
const kingDrasilEgg = "BT13-007";
const whiteDigimon = omnimon;
const filler = "BT1-009";
const deck = Array(10).fill(filler);

async function opponentAttacksSuspended(own: SeatSpec, defender: string) {
  const s = setupEngine(
    {
      0: { deck, ...own },
      1: { battleArea: [{ card: omnimon, as: "attacker" }], deck },
    },
    { autoAcceptOptional: true, autoSelectCards: true },
  );
  s.state.turnSeat = 1;
  s.state.memory = 0;
  await s.ready();
  const turn = s.engine.runOneTurn();
  await advance(s.engine).waitForMainPhase(1);
  expect(
    s.engine.applyIntent(1, {
      type: "attack",
      attackerPermanentId: s.perm("attacker").permanentId,
      target: { kind: "permanent", permanentId: s.perm(defender).permanentId },
    }),
  ).toEqual({ ok: true });
  await settle(() => !observe(s.engine).isAttacking() && s.state.pendingDecision === undefined, 5000);
  return { s, turn };
}

async function endTurn(s: EngineSetup, turn: Promise<unknown>) {
  advance(s.engine).endMainPhaseIfOpen(1);
  await turn;
}

const ownFieldCardIds = (s: EngineSetup) => s.state.players[0]!.battleArea.map((permanent) => permanent.topCard.cardId);

describe("P-255 Omnimon Incursion", () => {
  it("matches the printed card", () => {
    expect(getCardDefinition(cardId)).toMatchObject({
      cardId,
      set: "P",
      nameEn: "Omnimon Incursion",
      colors: ["White"],
      kinds: ["Option"],
      playCost: 6,
      types: ["Royal Knight"],
      rarity: "P",
    });
    expect(runtimeCompiledCard(cardId)).toMatchObject({ coverage: "full", residual: [] });
  });

  it("plays a play cost 6 or lower card with [Omnimon] in its text and places itself in the battle area", async () => {
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: whiteDigimon }],
          hand: [
            { card: cardId, as: "option" },
            { card: omnimonTextCost5, as: "cheap" },
            { card: expensiveOmnimon, as: "expensive" },
          ],
          deck,
        },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    s.state.memory = 6;
    await s.ready();
    expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("option").instanceId })).toEqual({
      ok: true,
    });
    await settle(() => ownFieldCardIds(s).includes(cardId) && s.state.pendingDecision === undefined);
    expect(ownFieldCardIds(s)).toEqual([whiteDigimon, omnimonTextCost5, cardId]);
    expect(s.state.players[0]!.hand.map((card) => card.cardId)).toEqual([expensiveOmnimon]);
    expect(s.state.memory).toBe(0);
    assertNoLoudGap(s);
  });

  it("plays [Omnimon] from the hand when the opponent deletes a [Royal Knight] trait Digimon in battle", async () => {
    const { s, turn } = await opponentAttacksSuspended(
      {
        battleArea: [
          { card: cardId, as: "option" },
          { card: royalKnight, as: "knight", suspended: true },
        ],
        hand: [{ card: omnimon, as: "omnimon" }],
      },
      "knight",
    );
    expect(ownFieldCardIds(s)).toEqual([omnimon]);
    expect(s.state.players[0]!.trash.map((card) => card.cardId).sort()).toEqual([cardId, royalKnight].sort());
    await endTurn(s, turn);
  });

  it("can play [Omnimon] from under a [King Drasil_7D6]", async () => {
    const { s, turn } = await opponentAttacksSuspended(
      {
        battleArea: [
          { card: cardId, as: "option" },
          { card: royalKnight, as: "knight", suspended: true },
          { card: kingDrasil, as: "drasil", under: [{ card: omnimon, as: "omnimon" }] },
        ],
      },
      "knight",
    );
    expect(ownFieldCardIds(s)).toEqual([kingDrasil, omnimon]);
    expect(s.perm("drasil").stack).toHaveLength(0);
    await endTurn(s, turn);
  });

  it("can play [Omnimon] from under a [King Drasil_7D6] in the breeding area", async () => {
    const { s, turn } = await opponentAttacksSuspended(
      {
        battleArea: [
          { card: cardId, as: "option" },
          { card: royalKnight, as: "knight", suspended: true },
        ],
        breeding: { card: kingDrasilEgg, as: "drasil", under: [{ card: omnimon, as: "omnimon" }] },
      },
      "knight",
    );
    expect(ownFieldCardIds(s)).toEqual([omnimon]);
    expect(s.state.players[0]!.breeding?.stack.map((card) => card.cardId)).toEqual([]);
    await endTurn(s, turn);
  });

  it("does not react when a Digimon without the [Royal Knight] trait leaves", async () => {
    const { s, turn } = await opponentAttacksSuspended(
      {
        battleArea: [
          { card: cardId, as: "option" },
          { card: plainLevel4, as: "plain", suspended: true },
        ],
        hand: [{ card: omnimon }],
      },
      "plain",
    );
    expect(ownFieldCardIds(s)).toEqual([cardId]);
    expect(s.state.players[0]!.hand.map((card) => card.cardId)).toEqual([omnimon]);
    await endTurn(s, turn);
  });

  it("does not react on your own turn", async () => {
    const s = setupEngine(
      {
        0: {
          battleArea: [
            { card: cardId, as: "option" },
            { card: royalKnight, as: "knight" },
          ],
          hand: [{ card: omnimon }],
          deck,
        },
        1: { battleArea: [{ card: omnimon, as: "defender", suspended: true }], deck },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    await s.ready();
    expect(
      s.engine.applyIntent(0, {
        type: "attack",
        attackerPermanentId: s.perm("knight").permanentId,
        target: { kind: "permanent", permanentId: s.perm("defender").permanentId },
      }),
    ).toEqual({ ok: true });
    await settle(() => !observe(s.engine).isAttacking() && s.state.pendingDecision === undefined, 5000);
    expect(ownFieldCardIds(s)).toEqual([cardId]);
    expect(s.state.players[0]!.hand.map((card) => card.cardId)).toEqual([omnimon]);
  });

  it.each([
    ["this card", 0, () => [cardId], () => [omnimon]],
    ["1 [Omnimon] from the trash", 1, () => [omnimon], () => []],
  ])("from security stops 1 attacker and adds %s to the hand", async (_label, choice, hand, trash) => {
    const s = setupEngine(
      {
        0: { security: [{ card: cardId, as: "securityOption" }], trash: [{ card: omnimon }], deck },
        1: {
          battleArea: [
            { card: filler, as: "attacker" },
            { card: filler, as: "second" },
          ],
          deck,
        },
      },
      { autoAcceptOptional: true, autoSelectCards: true, preferOptionIndex: choice },
    );
    s.state.turnSeat = 1;
    s.state.memory = 3;
    await s.ready();
    const turn = s.engine.runOneTurn();
    await advance(s.engine).waitForMainPhase(1);
    expect(
      s.engine.applyIntent(1, {
        type: "attack",
        attackerPermanentId: s.perm("attacker").permanentId,
        target: { kind: "player" },
      }),
    ).toEqual({ ok: true });
    await settle(() => s.events.some((event) => event.kind === "securityChecked") && !observe(s.engine).isAttacking());
    expect(s.state.players[0]!.hand.map((card) => card.cardId)).toEqual(hand());
    expect(s.state.players[0]!.trash.map((card) => card.cardId).filter((id) => id === omnimon)).toEqual(trash());
    expect(
      [s.perm("attacker"), s.perm("second")].some((permanent) => observe(s.engine).isRestricted(permanent, "attack")),
    ).toBe(true);
    await endTurn(s, turn);
  });
});
