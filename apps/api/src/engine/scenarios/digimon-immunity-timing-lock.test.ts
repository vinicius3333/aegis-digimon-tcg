import { expect, it } from "vitest";
import "#api/cards/index";
import fixture from "#api/engine/scenarios/digimon-immunity-timing-lock.fixture";
import { setupScenario } from "#api/engine/testkit/scenario";
import { settle } from "#api/engine/testkit/harness";
import { advance } from "#api/engine/testkit/advance";
import { observe } from "#api/engine/testkit/observe";

it.each([
  { lock: "digimonLock", immune: true, activates: true },
  { lock: "digimonLock", immune: false, activates: false },
  { lock: "optionLock", immune: true, activates: false },
])(
  "Digimon-effect immunity lifts only a Digimon's When Digivolving lock: $lock, immune=$immune",
  async ({ lock, immune, activates }) => {
    const preferInstanceIds: string[] = [];
    const s = setupScenario(fixture, { autoAcceptOptional: true, autoSelectCards: true, preferInstanceIds });
    const lucemon = s.perm("lucemon");
    preferInstanceIds.push(lucemon.permanentId, lucemon.topCard.instanceId, s.inst("discard").instanceId);
    await s.ready();
    const lockingTurn = s.engine.runOneTurn();
    await advance(s.engine).waitForMainPhase(0);

    expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst(lock).instanceId })).toEqual({ ok: true });
    await settle(() => observe(s.engine).timingEffectDisabled(lucemon, "whenDigivolving") && !s.state.pendingDecision);
    expect(observe(s.engine).timingEffectDisabled(lucemon, "whenDigivolving")).toBe(true);

    advance(s.engine).endMainPhaseIfOpen(0);
    await lockingTurn;
    s.state.turnSeat = 1;
    s.state.memory = 10;
    const immuneTurn = s.engine.runOneTurn();
    await advance(s.engine).waitForMainPhase(1);
    if (immune) {
      expect(s.engine.applyIntent(1, { type: "playCard", instanceId: s.inst("lordKnightmon").instanceId })).toEqual({
        ok: true,
      });
      await settle(
        () => observe(s.engine).hasRestriction(lucemon, "beAffected", "Digimon") && !s.state.pendingDecision,
      );
    }
    expect(observe(s.engine).hasRestriction(lucemon, "beAffected", "Digimon")).toBe(immune);

    s.state.memory = 10;
    expect(
      s.engine.applyIntent(1, {
        type: "digivolve",
        permanentId: lucemon.permanentId,
        instanceId: s.inst("chaosMode").instanceId,
      }),
    ).toEqual({ ok: true });
    await settle(() => lucemon.topCard.cardId === "EX14-051" && !s.state.pendingDecision);
    await settle();

    expect(s.state.players[1]!.trash.some((card) => card.instanceId === s.inst("discard").instanceId)).toBe(activates);
    expect(s.state.pendingDecision).toBeUndefined();
    advance(s.engine).endMainPhaseIfOpen(1);
    await immuneTurn;
  },
);
