import { expect, it } from "vitest";
import "../../cards/index.js";
import { advance } from "../testkit/advance.js";
import { settleAcrossTimers, setupEngine, settle } from "../testkit/harness.js";

it("lets the turn player's security-removal triggers from a prevented deletion resolve before the older pending Craniamon trigger", async () => {
  const preferred: string[] = [];
  const s = setupEngine(
    {
      0: {
        battleArea: [
          { card: "BT24-084", as: "inori" },
          { card: "BT26-103", as: "jupiter", under: ["BT26-029", "BT24-101"] },
          { card: "BT24-031", as: "elecmon", under: ["BT24-003"] },
        ],
        hand: [{ card: "BT24-034", as: "aegiomon" }],
        security: ["BT24-031"],
        deck: ["BT1-009", "BT1-009", "BT1-009", "BT1-009"],
      },
      1: {
        battleArea: [
          { card: "EX13-051", as: "guardromon" },
          { card: "EX13-062", as: "craniamon", under: ["EX13-047", "BT27-059", "EX13-056"] },
        ],
        hand: [{ card: "BT27-100", as: "waltz" }, "P-144"],
        security: ["BT1-009", "BT1-009", "BT1-009"],
        deck: ["BT1-009", "BT1-009", "BT1-009", "BT1-009"],
      },
    },
    {
      autoAcceptOptional: true,
      autoSelectCards: true,
      preferInstanceIds: preferred,
      preferTriggerKeys: ["BT27-100"],
    },
  );
  preferred.push(s.perm("jupiter").topCard.instanceId);
  s.state.turnSeat = 1;
  s.state.memory = 10;
  await s.ready();

  const waltzTurn = s.engine.runOneTurn();
  await advance(s.engine).waitForMainPhase(1);
  expect(s.engine.applyIntent(1, { type: "playCard", instanceId: s.inst("waltz").instanceId })).toEqual({ ok: true });
  await settle(
    () =>
      s.state.pendingDecision === undefined &&
      s.state.players[1]!.battleArea.some((permanent) => permanent.topCard?.cardId === "BT27-100"),
  );
  advance(s.engine).endMainPhaseIfOpen(1);
  await waltzTurn;

  s.state.turnSeat = 0;
  s.state.memory = 3;
  const attackTurn = s.engine.runOneTurn();
  await settleAcrossTimers(() => s.events.some((event) => event.kind === "blockWindowOpened"));
  expect(
    s.engine.applyIntent(1, { type: "declareBlock", blockerPermanentId: s.perm("craniamon").permanentId }),
  ).toEqual({ ok: true });
  await settleAcrossTimers(() =>
    s.events.some((event) => event.kind === "effectResolved" && event.sourceCardId === "EX13-062"),
  );

  const triggered = s.events
    .filter((event) => event.kind === "effectTriggered")
    .map((event) => `${event.sourceCardId}/${event.timing}`);
  expect(triggered.indexOf("BT24-003/whenSecurityRemoved")).toBeGreaterThan(-1);
  expect(triggered.indexOf("BT24-003/whenSecurityRemoved")).toBeLessThan(triggered.indexOf("EX13-062/whenSuspended"));
  expect(s.events).toContainEqual(expect.objectContaining({ kind: "digivolved", seat: 0, cardId: "BT24-034" }));
  await advance(s.engine).waitForMainPhase(0);
  advance(s.engine).endMainPhaseIfOpen(0);
  await attackTurn;
});
