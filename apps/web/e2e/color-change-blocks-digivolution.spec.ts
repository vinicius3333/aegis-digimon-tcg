import fixture from "@api-fixtures/color-change-blocks-digivolution.fixture";
import { test, expect } from "@e2e/scenario-page";

test.use({ holdBotAfterTurn: 3 });

for (const viewport of [
  { width: 412, height: 780 },
  { width: 1440, height: 1000 },
]) {
  test(`names the changed color that refuses a digivolution at ${viewport.width}x${viewport.height}`, async ({
    scenario,
    page,
  }) => {
    await page.setViewportSize(viewport);
    const refs = await scenario.openFixture(fixture);
    await scenario.resolveUntil((state) => state.turnSeat === 0 && state.phase === "Main" && !state.pendingDecision);
    await scenario.idle();
    await scenario.hand("Leopardmon");
    await page.getByRole("button", { name: "Digivolve", exact: true }).click();
    await page.locator(`[data-drop="perm-you"][data-id="${refs.permanentId("recolored")}"]`).click();
    const refusal = page.getByText("An effect changed this card's color to Red, so that card can't digivolve here");
    await expect(refusal).toBeInViewport({ ratio: 1 });

    await page.locator(`[data-drop="perm-you"][data-id="${refs.permanentId("green")}"]`).click();
    await scenario.resolveUntil(
      (state) =>
        state.players[0]!.battleArea.find((permanent) => permanent.permanentId === refs.permanentId("green"))?.topCard
          .cardId === "EX13-043",
    );
    await scenario.healthy();
  });
}
