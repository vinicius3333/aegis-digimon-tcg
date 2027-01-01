import type { DecisionRequest } from "@aegis/shared/protocol/events";
import { EffectTiming } from "@aegis/shared";
import { describe, expect, it } from "vitest";
import "#api/cards/index";
import { advance } from "#api/engine/testkit/advance";
import { settle, setupEngine } from "#api/engine/testkit/harness";
import { buildReplayDecisionPoint } from "#api/replays/analysis/buildReplayDecisionPoint";

describe("buildReplayDecisionPoint", () => {
  it("names the Digimon on the board but never a face-down card the player picked blindly", async () => {
    const s = setupEngine(
      {
        0: { battleArea: [{ card: "BT24-018", as: "attacker", suspended: true }] },
        1: { security: ["BT1-013", "BT1-015", "BT1-045"] },
      },
      { autoAcceptOptional: true, autoSelectCards: false },
    );
    const answer = (request: DecisionRequest, instanceId: string) =>
      buildReplayDecisionPoint({
        engine: s.engine,
        seat: 0,
        intent: {
          type: "respondDecision",
          decisionId: request.decisionId,
          response: { kind: "selectCards", instanceIds: [instanceId] },
        },
        request,
        frameIndex: 0,
        inputIndex: 0,
      })!.decision;

    void advance(s.engine).fire(EffectTiming.WhenDigivolving, s.perm("attacker"));
    await settle(() => s.decisions.at(-1)?.req.kind === "selectCards");
    const blind = s.decisions.at(-1)!.req;
    const security = s.state.players[1]!.security.map((card) => card.instanceId);
    expect(blind.options?.candidateInstanceIds).toEqual(security);
    expect(answer(blind, security[1]!)).toMatchObject({ options: [{ action: "selectCard" }], chosen: [0] });
    expect(JSON.stringify(answer(blind, security[1]!))).not.toMatch(/BT1-0(13|15|45)/);

    const { permanentId } = s.perm("attacker");
    const onBoard = { ...blind, options: { candidateInstanceIds: [permanentId] } };
    expect(answer(onBoard, permanentId).options).toEqual([{ action: "selectCard", cardId: "BT24-018" }]);
  });
});
