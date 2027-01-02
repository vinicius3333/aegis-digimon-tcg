import { Phase, type Intent } from "@aegis/shared";
import { describe, expect, it } from "vitest";
import "#api/cards/index";
import { BotPlayer } from "#api/bot/BotPlayer";
import { createEvaluationPolicy } from "#api/bot/policy";
import { mainActionReady } from "#api/bot/training/actions";
import { advance } from "#api/engine/testkit/advance";
import { settleAcrossTimers, setupEngine } from "#api/engine/testkit/harness";

describe("BotPlayer after a postponed turn end", () => {
  it("keeps playing when an effect after its pass moves the memory back", async () => {
    let bot: BotPlayer | undefined;
    const setup = setupEngine(
      {
        0: {
          battleArea: [
            { card: "EX3-045", as: "hydramon" },
            { card: "BT10-047", as: "redVegiemon" },
          ],
          deck: ["BT1-009", "BT1-009"],
        },
        1: { battleArea: [{ card: "BT14-037", as: "ace", suspended: true }], security: 3 },
      },
      { keepTurnOpenWithoutActions: true, onEvent: (event) => bot?.onEvent(event) },
    );
    const turn = setup.engine.runOneTurn();
    await advance(setup.engine).waitForMainPhase(0);
    setup.perm("hydramon").isSuspended = true;
    setup.perm("redVegiemon").isSuspended = true;
    const sent: Intent[] = [];
    bot = new BotPlayer(
      0,
      setup.state,
      (intent) => {
        sent.push(intent);
        return setup.engine.applyIntent(0, intent);
      },
      {
        policy: { ...createEvaluationPolicy(), chooseMainAction: () => ({ type: "endPhase" }) },
        thinkDelay: async () => {},
        canChooseMainAction: () => mainActionReady(setup.engine),
      },
    );
    bot.onEvent({ kind: "phaseChanged", phase: Phase.Main, turnSeat: 0, turnCount: setup.state.turnCount });

    await settleAcrossTimers(() => setup.events.some(({ kind }) => kind === "turnEnded"));

    expect(setup.events).toContainEqual({ kind: "memoryChanged", from: -3, to: 0, reason: "overflow" });
    expect(sent).toEqual([{ type: "endPhase" }, { type: "endPhase" }]);
    expect(setup.events.some(({ kind }) => kind === "turnEnded")).toBe(true);
    bot.dispose();
    await turn;
  });
});
