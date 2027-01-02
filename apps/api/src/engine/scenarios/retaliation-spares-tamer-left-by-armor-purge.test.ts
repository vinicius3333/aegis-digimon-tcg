import { describe, expect, it } from "vitest";
import "#api/cards/index";
import type { PermanentSpec } from "#api/engine/scenario/types";
import fixture from "#api/engine/scenarios/retaliation-spares-tamer-left-by-armor-purge.fixture";
import { advance } from "#api/engine/testkit/advance";
import { finishTurnLoop } from "#api/engine/testkit/finishTurnLoop";
import { settle } from "#api/engine/testkit/harness";
import { observe } from "#api/engine/testkit/observe";
import { setupScenario } from "#api/engine/testkit/scenario";

type BattleParams = { retaliating?: Partial<PermanentSpec>; stegomon?: Partial<PermanentSpec> };

async function battleStegomon({ retaliating, stegomon }: BattleParams) {
  const setup = setupScenario(
    {
      ...fixture,
      board: {
        0: {
          ...fixture.board[0],
          battleArea: fixture.board[0]!.battleArea!.map((spec) => ({ ...(spec as PermanentSpec), ...retaliating })),
        },
        1: {
          ...fixture.board[1],
          battleArea: fixture.board[1]!.battleArea!.map((spec) => ({ ...(spec as PermanentSpec), ...stegomon })),
        },
      },
    },
    { autoSelectCards: true },
  );
  const loop = setup.engine.startTurnLoop();
  await advance(setup.engine).waitForMainPhase(0);
  const stegomonTopId = setup.perm("stegomon").topCard.instanceId;
  const retaliatingTopId = setup.perm("retaliating").topCard.instanceId;
  expect(
    setup.engine.applyIntent(0, {
      type: "attack",
      attackerPermanentId: setup.perm("retaliating").permanentId,
      target: { kind: "permanent", permanentId: setup.perm("stegomon").permanentId },
    }),
  ).toEqual({ ok: true });
  const [attackingPlayer, defendingPlayer] = setup.state.players;
  await settle(
    () =>
      attackingPlayer!.trash.some((card) => card.instanceId === retaliatingTopId) &&
      !observe(setup.engine).isAttacking() &&
      setup.state.pendingDecision === undefined,
  );
  return {
    setup,
    loop,
    stegomonTopId,
    defendingTopIds: defendingPlayer!.battleArea.map((permanent) => permanent.topCard.instanceId),
    defendingTrashIds: defendingPlayer!.trash.map((card) => card.instanceId),
  };
}

describe("Retaliation against a Digimon that Armor Purge turns into a Tamer", () => {
  it("trashes only the top card of a Digimon hit by two Retaliations and leaves the Tamer in play", async () => {
    const { setup, loop, stegomonTopId, defendingTopIds, defendingTrashIds } = await battleStegomon({});
    try {
      expect(defendingTrashIds).toEqual([stegomonTopId]);
      expect(defendingTopIds).toEqual([setup.inst("kurataTamer").instanceId]);
    } finally {
      await finishTurnLoop({ setup, loop });
    }
  });

  it("leaves the Tamer in play when Armor Purge already answered the tied battle", async () => {
    const { setup, loop, stegomonTopId, defendingTopIds, defendingTrashIds } = await battleStegomon({
      retaliating: { under: ["ST23-12"], dp: 6000 },
    });
    try {
      expect(defendingTrashIds).toEqual([stegomonTopId]);
      expect(defendingTopIds).toEqual([setup.inst("kurataTamer").instanceId]);
    } finally {
      await finishTurnLoop({ setup, loop });
    }
  });

  it("still deletes the Digimon that Armor Purge uncovers", async () => {
    const { setup, loop, stegomonTopId, defendingTopIds, defendingTrashIds } = await battleStegomon({
      stegomon: { under: [{ card: "BT1-010", as: "uncoveredDigimon" }] },
    });
    try {
      expect(defendingTrashIds).toEqual(
        expect.arrayContaining([stegomonTopId, setup.inst("uncoveredDigimon").instanceId]),
      );
      expect(defendingTopIds).toEqual([]);
    } finally {
      await finishTurnLoop({ setup, loop });
    }
  });
});
