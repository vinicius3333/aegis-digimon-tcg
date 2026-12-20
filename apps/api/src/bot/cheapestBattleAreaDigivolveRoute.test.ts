import { expect, it } from "vitest";
import { buildBotView } from "#api/bot/view";
import "#api/cards/index";
import { setupEngine } from "#api/engine/testkit/harness";

it("prices a battle-area digivolve at its cheapest alternate route", async () => {
  const setup = setupEngine({
    0: {
      battleArea: [{ card: "BT24-014", as: "base" }],
      hand: [{ card: "BT24-101", as: "jupitermon" }],
      security: ["AD1-001", "AD1-001"],
    },
  });
  setup.state.memory = 10;
  setup.state.turnCount = 2;
  await setup.ready();
  await setup.engine.recomputeContinuousEffects();
  const view = buildBotView(setup.state, 0)!;
  const jupitermon = view.hand.find((card) => card.instanceId === setup.inst("jupitermon").instanceId);
  expect(jupitermon?.digivolveRoutes?.[setup.perm("base").permanentId]).toEqual({
    cost: 2,
    alternateRequirementIndex: 1,
  });
});
