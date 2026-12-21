import fixture from "@api-fixtures/leopard-mode-vortex.fixture";
import { test, expect } from "@e2e/scenario-page";
import { stubCardArtwork } from "@e2e/card-artwork";

test.use({ holdBotAfterTurn: 0 });
test("Leopard Mode can save its source for the Vortex attack", async ({ scenario, page }) => {
  await stubCardArtwork(page);
  const refs = await scenario.openFixture(fixture, "normal", "none");
  await scenario.resolveUntil((s) => s.phase === "Main" && !s.pendingDecision);
  await scenario.evolve("Leopardmon: Leopard Mode", refs.permanentId("base"));
  await scenario.resolveUntil(
    (s) => s.players[0]!.battleArea[0]!.topCard.cardId === "EX14-033" && !s.pendingDecision,
    () => ({ accept: false }),
  );
  expect((await scenario.snapshot()).players[0]!.battleArea[0]!.stack.map((c) => c.cardId)).toContain("BT13-056");
  await page.getByRole("button", { name: /^end turn$/i }).click();
  await scenario.resolveUntil(
    (s) => s.turnSeat === 1 && !s.pendingDecision && !s.combatWindow,
    (d) => ({ accept: d.options.timing !== "EndOfAttack" }),
  );
  const final = await scenario.snapshot();
  expect(final.players[1]!.battleArea).toHaveLength(0);
  expect(final.players[0]!.hand.map((c) => c.cardId)).toContain("BT13-056");
  expect(final.players[0]!.battleArea[0]!.isSuspended).toBe(false);
  await scenario.healthy();
});
