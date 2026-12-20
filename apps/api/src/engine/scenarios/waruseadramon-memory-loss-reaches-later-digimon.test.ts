import { expect, it } from "vitest";
import { Phase } from "@aegis/shared/schema/enums";
import "#api/cards/index";
import fixture from "#api/engine/scenarios/waruseadramon-memory-loss-reaches-later-digimon.fixture";
import { setupScenario } from "#api/engine/testkit/scenario";
import { settle } from "#api/engine/testkit/harness";
import { advance } from "#api/engine/testkit/advance";

it("gives the WaruSeadramon memory loss to an opponent Digimon that enters after the effect", async () => {
  const s = setupScenario(fixture, { autoAcceptOptional: true, autoSelectCards: true });
  s.state.phase = Phase.Main;
  await s.ready();
  const attackerPermanentId = s.perm("waruSeadramon").permanentId;
  const opponentTrash = () => s.state.players[1]!.trash.map(({ instanceId }) => instanceId);

  expect(s.engine.applyIntent(0, { type: "attack", attackerPermanentId, target: { kind: "player" } })).toEqual({
    ok: true,
  });
  await settle(() => opponentTrash().includes(s.inst("firstPlayed").instanceId) && !s.state.pendingDecision);
  expect(s.state.memory).toBe(4);

  await advance(s.engine).verb.unsuspend([attackerPermanentId]);
  expect(s.engine.applyIntent(0, { type: "attack", attackerPermanentId, target: { kind: "player" } })).toEqual({
    ok: true,
  });
  await settle(() => opponentTrash().includes(s.inst("laterPlayed").instanceId) && !s.state.pendingDecision);
  expect(s.state.memory).toBe(5);
});
