import fixture from "@api-fixtures/victorygreymon-terminal-security.fixture";
import { test, expect } from "@e2e/scenario-page";
import { stubCardArtwork } from "@e2e/card-artwork";

test("VictoryGreymon can use Dramon Breaker from security with only a blue TERMINAL Tamer", async ({
  scenario,
  page,
}) => {
  await stubCardArtwork(page);
  await scenario.openFixture(fixture, "normal", "none");
  await scenario.resolveUntil((s) => s.turnSeat === 0 && !s.pendingDecision && !s.combatWindow);
  const state = await scenario.snapshot();
  expect(state.players[1]!.battleArea).toHaveLength(0);
  expect(state.players[0]!.trash.map((c) => c.cardId)).toContain("EX14-012");
  expect(state.players[0]!.securityCount).toBe(1);
  await scenario.healthy();
});
