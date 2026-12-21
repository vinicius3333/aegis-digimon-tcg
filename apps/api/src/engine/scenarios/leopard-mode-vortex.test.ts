import { expect, it } from "vitest";
import { advance } from "#api/engine/testkit/advance";
import { setupScenario } from "#api/engine/testkit/scenario";
import { settle } from "#api/engine/testkit/harness";
import fixture from "#api/engine/scenarios/leopard-mode-vortex.fixture";
import "#api/cards/index";

it("can keep Leopardmon under Leopard Mode on digivolution and return it during a Vortex attack", async () => {
  const declinePrompts = ["By returning", "Digivolve"];
  const s = setupScenario(fixture, {
    autoSelectCards: true,
    autoOrderTriggers: true,
    autoAcceptOptional: true,
    declinePrompts,
  });
  const turn = s.engine.runOneTurn();
  await advance(s.engine).waitForMainPhase(0);
  const base = s.perm("base");
  const original = base.topCard.instanceId;
  expect(
    s.engine.applyIntent(0, {
      type: "digivolve",
      permanentId: base.permanentId,
      instanceId: s.inst("mode").instanceId,
      useAlternateCost: true,
    }),
  ).toEqual({ ok: true });
  await settle(
    () =>
      s.decisions.some(({ req }) => req.sourceCardId === "EX14-033" && req.kind === "optional") &&
      s.state.pendingDecision === undefined,
  );
  expect(base.stack.map((card) => card.instanceId)).toContain(original);
  expect(s.state.players[0]!.hand.map((card) => card.instanceId)).not.toContain(original);
  declinePrompts.shift();
  expect(s.engine.applyIntent(0, { type: "endPhase" })).toEqual({ ok: true });
  await turn;
  expect(s.state.players[1]!.battleArea).toHaveLength(0);
  expect(base.isSuspended).toBe(false);
  expect(base.stack.map((card) => card.cardId)).toEqual(["BT1-071"]);
  expect(s.state.players[0]!.hand.map((card) => card.instanceId)).toContain(original);
});
