import { expect, it } from "vitest";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import { observe } from "#api/engine/testkit/observe";
import "#api/cards/index";

it("WereGarurumon suspends 1 Digimon, then gives 1 of yours +3000 DP when digivolving", async () => {
  const s = setupEngine(
    {
      0: { battleArea: [{ card: "EX14-028", as: "garurumon" }], hand: [{ card: "EX14-032", as: "were" }] },
      1: { battleArea: [{ card: "BT1-064", as: "rival" }] },
    },
    { autoAcceptOptional: true, autoSelectCards: true, autoOrderTriggers: true },
  );
  s.state.memory = 3;
  await s.ready();
  expect(
    s.engine.applyIntent(0, {
      type: "digivolve",
      permanentId: s.perm("garurumon").permanentId,
      instanceId: s.inst("were").instanceId,
    }),
  ).toEqual({ ok: true });
  await settle(() => s.state.pendingDecision === undefined && s.perm("garurumon").topCard?.cardId === "EX14-032");
  const suspended = [...s.state.players[0]!.battleArea, ...s.state.players[1]!.battleArea].filter(
    (permanent) => permanent.isSuspended,
  );
  expect(suspended).toHaveLength(1);
  expect(s.perm("garurumon").currentDP).toBeGreaterThanOrEqual(10000);
  expect(observe(s.engine).hasKeyword(s.perm("garurumon"), "Vortex")).toBe(true);
});

it("WereGarurumon grants Alliance as an inherited effect", async () => {
  const s = setupEngine({
    0: {
      battleArea: [
        { card: "BT1-071", as: "host", under: ["EX14-032"] },
        { card: "EX14-032", as: "were" },
      ],
    },
  });
  await s.ready();
  expect(observe(s.engine).hasKeyword(s.perm("host"), "Alliance")).toBe(true);
  expect(observe(s.engine).hasKeyword(s.perm("were"), "Alliance")).toBe(false);
});
