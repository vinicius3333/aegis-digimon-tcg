import { describe, expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared";
import { advance } from "../../engine/testkit/advance.js";
import { setupEngine, settle } from "../../engine/testkit/harness.js";
import "../index.js";

describe("BT26-031 Gonozan: Murashigure on a Digimon unaffected by its effects", () => {
  it("applies both DP reductions once the immunity ends before their turn ends", async () => {
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: "BT26-052", as: "glowingDawn" }],
          hand: [{ card: "BT26-031", as: "murasamemon" }],
          security: [{ card: "BT1-009", as: "cost" }],
        },
        1: { battleArea: [{ card: "EX13-062", as: "craniamon" }], deck: [{ card: "BT1-009" }, { card: "BT1-009" }] },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    s.state.memory = 4;
    await s.ready();
    await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("craniamon"));
    const craniamonTopId = s.perm("craniamon").topCard.instanceId;
    const optionId = s.inst("murasamemon").instanceId;

    expect(s.engine.applyIntent(0, { type: "playCard", instanceId: optionId, useAs: "option" } as never)).toEqual({
      ok: true,
    });
    await settle(() => s.state.players[0]!.trash.some(({ instanceId }) => instanceId === optionId));

    expect(s.state.players[0]!.security).toHaveLength(0);
    expect(s.perm("craniamon").currentDP).toBe(12000);

    s.engine.startTurnLoop();
    await advance(s.engine).waitForMainPhase(0);
    advance(s.engine).endMainPhaseIfOpen(0);
    await advance(s.engine).waitForMainPhase(1);

    expect(s.state.players[1]!.battleArea.some((permanent) => permanent.topCard?.instanceId === craniamonTopId)).toBe(
      false,
    );
  });
});
