import type { DecisionRequest } from "@aegis/shared";
import { expect, it } from "vitest";
import "#api/cards/index";
import fixture from "#api/engine/scenarios/leave-protection-names-the-removing-effect.fixture";
import { advance } from "#api/engine/testkit/advance";
import { settle, type EngineSetup } from "#api/engine/testkit/harness";
import { setupScenario } from "#api/engine/testkit/scenario";

const REMOVING_EFFECT = { sourceCardId: "EX13-023", timing: "WhenDigivolving" };

async function digivolveIntoUlforce(s: EngineSetup): Promise<void> {
  await advance(s.engine).waitForMainPhase(0);
  expect(
    s.engine.applyIntent(0, {
      type: "digivolve",
      permanentId: s.perm("zudomon").permanentId,
      instanceId: s.inst("ulforce").instanceId,
    }),
  ).toEqual({ ok: true });
}

function getPendingRequest(s: EngineSetup): DecisionRequest {
  return s.decisions.find(({ req }) => req.decisionId === s.state.pendingDecision!.decisionId)!.req;
}

function answerOptional(s: EngineSetup, seat: 0 | 1, request: DecisionRequest, accept: boolean): void {
  expect(request.kind).toBe("optional");
  expect(
    s.engine.applyIntent(seat, {
      type: "respondDecision",
      decisionId: request.decisionId,
      response: { kind: "optional", accept },
    }),
  ).toEqual({ ok: true });
}

async function skipOrientationAndAcceptReturn(s: EngineSetup): Promise<void> {
  await settle(() => s.state.pendingDecision?.kind === "optional");
  const orientation = getPendingRequest(s);
  answerOptional(s, 0, orientation, false);
  await settle(() => s.state.pendingDecision?.seat === 0 && getPendingRequest(s) !== orientation);
  answerOptional(s, 0, getPendingRequest(s), true);
}

async function waitForProtectionPrompt(s: EngineSetup, previousId?: string): Promise<DecisionRequest> {
  await settle(() => s.state.pendingDecision?.seat === 1 && s.state.pendingDecision.decisionId !== previousId);
  return getPendingRequest(s);
}

function listTargetEvents(s: EngineSetup) {
  return s.events.filter((event) => event.kind === "effectTargetsSelected");
}

it.each([true, false])(
  "ties each protection prompt to the return that raised it when the first protection is accepted: %s",
  async (accept) => {
    const s = setupScenario(fixture, { autoOrderTriggers: true, declineDigiXros: true });
    await s.ready();
    const loop = s.engine.startTurnLoop();
    try {
      const ulforceId = s.perm("zudomon").permanentId;
      const alphamonId = s.perm("alphamon").permanentId;
      await digivolveIntoUlforce(s);
      await skipOrientationAndAcceptReturn(s);

      const first = await waitForProtectionPrompt(s);
      expect(first).toMatchObject({ kind: "optional", sourceCardId: "EX13-057" });
      expect(first.options?.affectedPermanentIds).toEqual([alphamonId]);
      expect(first.options?.leaveCause).toEqual({ ...REMOVING_EFFECT, sourcePermanentId: ulforceId });
      expect(listTargetEvents(s)).toEqual([
        { kind: "effectTargetsSelected", seat: 0, sourcePermanentId: ulforceId, targetPermanentIds: [alphamonId] },
      ]);
      const announcedAt = s.events.findIndex(
        (event) => event.kind === "effectTriggered" && event.sourceCardId === REMOVING_EFFECT.sourceCardId,
      );
      expect(announcedAt).toBeGreaterThanOrEqual(0);
      expect(announcedAt).toBeLessThan(s.events.findIndex((event) => event.kind === "effectTargetsSelected"));

      answerOptional(s, 1, first, accept);
      const second = await waitForProtectionPrompt(s, first.decisionId);
      expect(second.options?.leaveCause).toEqual({ ...REMOVING_EFFECT, sourcePermanentId: ulforceId });
      const protections = s.events.flatMap((event) =>
        event.kind === "effectResolved" && event.sourceCardId === "EX13-057" ? [event.protection] : [],
      );
      expect(protections).toEqual(
        accept
          ? [{ permanents: [{ permanentId: alphamonId, cardId: "EX13-060" }], leaveCause: first.options?.leaveCause }]
          : [],
      );
      answerOptional(s, 1, second, false);
      await settle(() => s.state.pendingDecision === undefined);

      expect(s.state.players[1]!.battleArea.some(({ permanentId }) => permanentId === alphamonId)).toBe(accept);
      expect(listTargetEvents(s)).toHaveLength(1);
    } finally {
      s.engine.applyIntent(0, { type: "surrender" });
      await loop;
    }
  },
);
