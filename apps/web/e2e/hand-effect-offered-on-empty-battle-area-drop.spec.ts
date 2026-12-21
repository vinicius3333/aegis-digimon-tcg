import fixture from "../../api/src/engine/scenarios/hand-effect-offered-on-empty-battle-area-drop.fixture";
import { test, expect } from "./scenario-page";
import { GamePage } from "./game-page";

for (const width of [412, 1440]) {
  test(`dropping a card with a [Hand] effect on the empty battle area offers that effect at width ${width}`, async ({
    scenario,
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    const refs = await scenario.openFixture(fixture, "normal", "none");
    await scenario.resolveUntil((state) => state.turnSeat === 0 && state.phase === "Main" && !state.pendingDecision);

    await new GamePage(page).dragCardTo(/^MetalSeadramon$/i, page.locator('[data-drop="battle-you"]'));
    await page.getByRole("button", { name: /^Activate effect: \[Hand\] \[Main\]/ }).click();
    await scenario.resolveUntil(
      (state) =>
        !state.pendingDecision &&
        state.players[0]!.battleArea.some(
          (permanent) => permanent.topCard.instanceId === refs.instanceId("metalSeadramon"),
        ),
      () => ({ accept: true }),
    );

    const state = await scenario.snapshot();
    expect(state.memory).toBe(0);
    expect(state.turnSeat).toBe(0);
    await scenario.healthy();
  });
}
