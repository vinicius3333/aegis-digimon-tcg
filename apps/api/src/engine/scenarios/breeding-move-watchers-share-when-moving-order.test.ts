import { Phase } from "@aegis/shared/schema/enums";
import { describe, expect, it } from "vitest";
import "#api/cards/index";
import type { GameEvent } from "@aegis/shared";
import { settle } from "#api/engine/testkit/harness";
import { setupScenario } from "#api/engine/testkit/scenario";
import fixture from "#api/engine/scenarios/breeding-move-watchers-share-when-moving-order.fixture";

function getResolvedSources(events: readonly GameEvent[]): string[] {
  return events.flatMap((event) =>
    event.kind === "effectResolved" && ["BT8-092", "EX13-049"].includes(event.sourceCardId) ? [event.sourceCardId] : [],
  );
}

describe("breeding move watchers and [When Moving] effects", () => {
  it.each([
    { first: "BT8-092", second: "EX13-049" },
    { first: "EX13-049", second: "BT8-092" },
  ])("lets the turn player resolve $first before $second after the breeding action", async ({ first, second }) => {
    const s = setupScenario(fixture, {
      autoSelectCards: true,
      autoChooseOption: true,
      autoAcceptOptional: true,
      preferTriggerKeys: [first],
    });
    s.state.phase = Phase.Breeding;

    expect(s.engine.applyIntent(0, { type: "moveFromBreeding", permanentId: s.perm("dorumon").permanentId })).toEqual({
      ok: true,
    });
    await settle(() => getResolvedSources(s.events).length === 2 && s.state.pendingDecision === undefined);

    expect(s.decisions.filter(({ req }) => req.kind === "orderTriggers")).toHaveLength(1);
    expect(getResolvedSources(s.events)).toEqual([first, second]);
    expect(s.state.memory).toBe(2);
  });

  it.each([
    { first: "BT8-092", second: "EX13-049" },
    { first: "EX13-049", second: "BT8-092" },
  ])(
    "lets the turn player resolve $first before $second when an effect moves the Digimon",
    async ({ first, second }) => {
      const s = setupScenario(fixture, {
        autoSelectCards: true,
        autoChooseOption: true,
        autoAcceptOptional: true,
        preferTriggerKeys: [first],
      });
      s.state.phase = Phase.Main;
      await s.engine.recomputeContinuousEffects();
      await s.ready();
      const mimi = s.perm("mimi");
      const [{ effectKey }] = JSON.parse(mimi.activatableEffectsJson) as [{ effectKey: string }];

      expect(
        s.engine.applyIntent(0, { type: "activateEffect", sourceInstanceId: mimi.topCard!.instanceId, effectKey }),
      ).toEqual({ ok: true });
      await settle(() => getResolvedSources(s.events).length === 2 && s.state.pendingDecision === undefined);

      expect(getResolvedSources(s.events)).toEqual([first, second]);
      expect(s.state.memory).toBe(2);
    },
  );
});
