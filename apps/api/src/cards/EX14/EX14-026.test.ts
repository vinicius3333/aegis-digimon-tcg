import { expect, it } from "vitest";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import { observe } from "#api/engine/testkit/observe";
import "#api/cards/index";

async function digivolveGabumon(target: string, memory: number) {
  const s = setupEngine({
    0: { battleArea: [{ card: "EX14-026", as: "gabumon" }], hand: [{ card: target, as: "target" }] },
  });
  s.state.memory = memory;
  await s.ready();
  expect(
    s.engine.applyIntent(0, {
      type: "digivolve",
      permanentId: s.perm("gabumon").permanentId,
      instanceId: s.inst("target").instanceId,
    }),
  ).toEqual({ ok: true });
  await settle(() => s.perm("gabumon").topCard?.cardId === target);
  return s;
}

it("Gabumon digivolves into a Beast Digimon for 1 less", async () => {
  expect((await digivolveGabumon("EX14-028", 2)).state.memory).toBe(1);
});

it("Gabumon pays full cost into a Digimon without the Beast trait", async () => {
  expect((await digivolveGabumon("BT1-071", 2)).state.memory).toBe(1);
});

it("Gabumon has the Beast trait and its inherited effect boosts only suspended Digimon", async () => {
  const s = setupEngine({
    0: {
      battleArea: [
        { card: "EX14-026", as: "gabumon" },
        { card: "BT1-071", as: "host", under: ["EX14-026"], suspended: true },
        { card: "BT1-065", as: "other", suspended: true },
      ],
    },
  });
  await s.ready();
  expect(observe(s.engine).hasEffectiveTrait(s.perm("gabumon"), "Beast")).toBe(true);
  expect(s.perm("host").currentDP).toBe(7000);
  expect(s.perm("other").currentDP).toBe(5000);
  expect(s.perm("gabumon").currentDP).toBe(2000);
});
