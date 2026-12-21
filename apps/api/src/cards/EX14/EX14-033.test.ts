import { expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import { observe } from "#api/engine/testkit/observe";
import "#api/cards/index";

it("Leopard Mode returns a Leopardmon source to unsuspend 1 Digimon once per turn", async () => {
  const s = setupEngine(
    {
      0: {
        battleArea: [
          { card: "EX14-033", as: "leopard", under: ["BT1-071", "BT13-056", "BT13-056"] },
          { card: "EX14-028", as: "tired", suspended: true },
        ],
      },
    },
    { autoAcceptOptional: true, autoSelectCards: true },
  );
  await s.ready();
  const leopard = s.perm("leopard");
  await advance(s.engine).fireForPermanent(EffectTiming.WhenDigivolving, leopard);
  await settle(() => s.state.pendingDecision === undefined);
  expect(s.perm("tired").isSuspended).toBe(false);
  expect(s.state.players[0]!.hand.map((card) => card.cardId)).toEqual(["BT13-056"]);

  s.perm("tired").isSuspended = true;
  await advance(s.engine).fireForPermanent(EffectTiming.OnUseAttack, leopard, {
    attackerPermanentId: leopard.permanentId,
  });
  await settle(() => s.state.pendingDecision === undefined);
  expect(s.perm("tired").isSuspended).toBe(true);
  expect(s.state.players[0]!.hand.map((card) => card.cardId)).toEqual(["BT13-056"]);
});

it("Leopard Mode has Rush, Piercing and Vortex", async () => {
  const s = setupEngine({ 0: { battleArea: [{ card: "EX14-033", as: "leopard" }] } });
  await s.ready();
  for (const keyword of ["Rush", "Vortex"]) {
    expect(observe(s.engine).hasKeyword(s.perm("leopard"), keyword)).toBe(true);
  }
  expect(observe(s.engine).hasPierce(s.perm("leopard"))).toBe(true);
});

it("Leopard Mode digivolves into a Leopardmon in the hand at the end of its attack", async () => {
  const s = setupEngine(
    {
      0: {
        battleArea: [{ card: "EX14-033", as: "leopard" }],
        hand: [{ card: "EX13-043", as: "next" }],
        deck: ["BT1-009", "BT1-010", "BT1-011"],
      },
      1: { security: ["BT1-009", "BT1-010", "BT1-011"], deck: ["BT1-009", "BT1-010"] },
    },
    { autoAcceptOptional: true, autoSelectCards: true, autoOrderTriggers: true },
  );
  s.state.memory = 3;
  await s.ready();
  expect(
    s.engine.applyIntent(0, {
      type: "attack",
      attackerPermanentId: s.perm("leopard").permanentId,
      target: { kind: "player" },
    }),
  ).toEqual({ ok: true });
  await settle(() => !observe(s.engine).isAttacking() && s.state.pendingDecision === undefined);
  expect(s.perm("leopard").topCard?.cardId).toBe("EX13-043");
  expect(s.state.memory).toBe(2);
});

it("Vulcan Crusher suspends the opponent's field, then returns 1 Digimon per 2 suspended to the deck top", async () => {
  const s = setupEngine(
    {
      0: { hand: [{ card: "EX14-033", as: "crusher" }], battleArea: [{ card: "EX14-028", as: "green" }] },
      1: {
        battleArea: [
          { card: "BT1-009", as: "a" },
          { card: "BT1-010", as: "b" },
          { card: "BT1-085", as: "tamer" },
        ],
        deck: ["BT1-011"],
      },
    },
    { autoAcceptOptional: true, autoSelectCards: true, autoOrderTriggers: true },
  );
  s.state.memory = 5;
  await s.ready();
  expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("crusher").instanceId })).toEqual({
    ok: true,
  });
  await settle(() => s.state.pendingDecision === undefined && s.state.players[1]!.battleArea.length === 2);
  const opponent = s.state.players[1]!;
  expect(opponent.battleArea.every((permanent) => permanent.isSuspended)).toBe(true);
  expect(opponent.deck).toHaveLength(2);
  expect(["BT1-009", "BT1-010"]).toContain(opponent.deck[0]!.cardId);
});
