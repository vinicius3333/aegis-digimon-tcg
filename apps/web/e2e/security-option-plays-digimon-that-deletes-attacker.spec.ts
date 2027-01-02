import fixture from "@api-fixtures/security-option-plays-digimon-that-deletes-attacker.fixture";
import { expect, test } from "@e2e/scenario-page";

test("reads the On Play of a Digimon a security Option played before it deletes the attacker", async ({ scenario }) => {
  const references = await scenario.openFixture(fixture, "normal", "none");
  await scenario.resolveUntil((state) => state.phase === "Main" && !state.pendingDecision);
  await scenario.attack(references.permanentId("attacker"));
  await scenario.resolveUntil((state) => state.players[0]!.battleArea.length === 0 && !state.pendingDecision);
  await scenario.idle();

  const { steps } = await scenario.presentation();
  const getFinish = (track: string) => steps.find((step) => step.track === track && step.phase === "finished")?.at;
  const clauseRead = getFinish("effectClause-2")!;
  const targetShown = getFinish("effectTargets")!;
  expect(getFinish("deleteBurst-1")).toBeGreaterThan(clauseRead);
  expect(targetShown).toBeGreaterThan(clauseRead);
  expect(getFinish("deleteBurst-2")).toBeGreaterThan(targetShown);
  await scenario.healthy();
});
