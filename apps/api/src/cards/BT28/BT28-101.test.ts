import { describe, expect, it } from "vitest";
import { getCardDefinition } from "@aegis/shared";
import { runtimeCompiledCard } from "#api/engine/effects/interpreter";
import { settle, setupEngine } from "#api/engine/testkit/harness";
import "../index.js";

const cardId = "BT28-101";
const gateOfDeadlySins = "EX6-006";
const beelzemon = "EX6-056";
const attacker = "BT1-024";
const filler = "BT1-013";
const deck = Array.from({ length: 6 }, () => filler);

type BoardOptions = { faceUp?: boolean; demon?: string; decline?: boolean; gateUnder?: string[] };

function setupAttack(options: BoardOptions) {
  return setupEngine(
    {
      0: { battleArea: [{ card: attacker, as: "attacker" }], deck },
      1: {
        battleArea: options.demon === undefined ? [] : [{ card: options.demon, as: "demon" }],
        ...(options.gateUnder === undefined
          ? {}
          : { breeding: { card: gateOfDeadlySins, as: "gate", under: options.gateUnder } }),
        security: [{ card: cardId, as: "invitation", faceUp: options.faceUp ?? true }, filler, filler],
        deck,
      },
    },
    options.decline === true
      ? { autoDeclineOptional: true, autoSelectCards: true }
      : { autoAcceptOptional: true, autoSelectCards: true },
  );
}

function attackPlayer(s: ReturnType<typeof setupAttack>) {
  return s.engine.applyIntent(0, {
    type: "attack",
    attackerPermanentId: s.perm("attacker").permanentId,
    target: { kind: "player" },
  });
}

describe("BT28-101 Invitation to the Underworld", () => {
  it("matches the printed card", () => {
    expect(getCardDefinition(cardId)).toMatchObject({
      cardId,
      set: "BT28",
      nameEn: "Invitation to the Underworld",
      colors: ["Purple"],
      kinds: ["Option"],
      playCost: 2,
      types: ["Seven Great Demon Lords"],
      rarity: "U",
    });
    expect(runtimeCompiledCard(cardId)).toMatchObject({ coverage: "full", residual: [] });
  });

  it("flips itself face down to redirect an attack to a [Seven Great Demon Lords] Digimon", async () => {
    const s = setupAttack({ demon: beelzemon });
    await s.ready();
    expect(attackPlayer(s)).toEqual({ ok: true });
    await settle(() => s.state.players[0]!.battleArea.length === 0 && s.state.pendingDecision === undefined);

    const security = s.state.players[1]!.security;
    expect(security).toHaveLength(3);
    expect(security[0]!.instanceId).toBe(s.inst("invitation").instanceId);
    expect(security[0]!.faceUp).toBe(false);
    expect(s.state.players[1]!.battleArea.map((permanent) => permanent.topCard.cardId)).toEqual([beelzemon]);
  });

  it("stays face up and lets the attack check security when declined", async () => {
    const s = setupAttack({ demon: beelzemon, decline: true });
    await s.ready();
    expect(attackPlayer(s)).toEqual({ ok: true });
    await settle(() => s.state.players[1]!.security.length === 2 && s.state.pendingDecision === undefined);

    expect(s.state.players[1]!.trash.map((card) => card.cardId)).toContain(cardId);
    expect(s.state.players[1]!.battleArea.map((permanent) => permanent.topCard.cardId)).toEqual([beelzemon]);
  });

  it("does nothing while face down", async () => {
    const s = setupAttack({ demon: beelzemon, faceUp: false, decline: true });
    await s.ready();
    expect(attackPlayer(s)).toEqual({ ok: true });
    await settle(() => s.state.players[1]!.security.length === 2 && s.state.pendingDecision === undefined);

    expect(s.state.players[1]!.battleArea.map((permanent) => permanent.topCard.cardId)).toEqual([beelzemon]);
  });

  it("adds the bottom security card to the hand and becomes the face-up bottom security card", async () => {
    const s = setupEngine({
      0: {
        battleArea: [{ card: beelzemon }],
        hand: [{ card: cardId, as: "invitation" }],
        security: [
          { card: filler, as: "top" },
          { card: filler, as: "bottom" },
        ],
      },
    });
    s.state.memory = 2;
    await s.ready();
    expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("invitation").instanceId })).toEqual({
      ok: true,
    });
    await settle(() => s.state.players[0]!.hand.length === 1 && s.state.pendingDecision === undefined);

    const player = s.state.players[0]!;
    expect(player.hand.map((card) => card.instanceId)).toEqual([s.inst("bottom").instanceId]);
    expect(player.security.map((card) => card.instanceId)).toEqual([
      s.inst("top").instanceId,
      s.inst("invitation").instanceId,
    ]);
    expect(player.security[1]!.faceUp).toBe(true);
    expect(s.state.memory).toBe(0);
  });

  it("suspends [Gate of Deadly Sins] to play a [Seven Great Demon Lords] Digimon from under it", async () => {
    const s = setupAttack({ faceUp: false, gateUnder: [beelzemon] });
    await s.ready();
    expect(attackPlayer(s)).toEqual({ ok: true });
    await settle(
      () =>
        s.state.players[1]!.battleArea.some((permanent) => permanent.topCard.cardId === beelzemon) &&
        s.state.pendingDecision === undefined,
    );

    const gate = s.state.players[1]!.breeding!;
    expect(gate.topCard.cardId).toBe(gateOfDeadlySins);
    expect(gate.isSuspended).toBe(true);
    expect(gate.stack).toHaveLength(0);
  });

  it("keeps [Gate of Deadly Sins] unsuspended when its security effect is declined", async () => {
    const s = setupAttack({ faceUp: false, gateUnder: [beelzemon], decline: true });
    await s.ready();
    expect(attackPlayer(s)).toEqual({ ok: true });
    await settle(() => s.state.players[1]!.security.length === 2 && s.state.pendingDecision === undefined);

    const gate = s.state.players[1]!.breeding!;
    expect(gate.isSuspended).toBe(false);
    expect(gate.stack.map((card) => card.cardId)).toEqual([beelzemon]);
    expect(s.state.players[1]!.battleArea).toHaveLength(0);
  });
});
