import fixture from "@api-fixtures/homeros-main-actions.fixture";
import { test, expect } from "@playwright/test";
import { ScenarioPage } from "@e2e/scenario-page";
import { startBrowserServer } from "@e2e/server";
import { stubCardArtwork } from "@e2e/card-artwork";

test.use({ viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true });
test("Patamon can attack and digivolve after reconnecting during the Main phase with Homeros", async ({
  page,
}, info) => {
  const server = await startBrowserServer({ holdBotAfterTurn: 2 });
  const scenario = new ScenarioPage(page, server.useFixture);
  try {
    await stubCardArtwork(page);
    const refs = await scenario.openFixture(fixture, "normal", "none");
    await scenario.resolveUntil((s) => s.phase === "Breeding" && !s.pendingDecision);
    await page.locator('[data-drop="breeding-you"]').tap();
    await scenario.resolveUntil((s) => s.phase === "Main" && s.memory === 4 && !s.pendingDecision);
    await expect(page.getByRole("button", { name: /^End turn$/i })).toBeEnabled();
    const target = page.locator(`[data-drop="perm-you"][data-id="${refs.permanentId("patamon")}"]`);
    await target.tap();
    await expect(page.getByRole("button", { name: "Attack", exact: true })).toBeEnabled();
    const roomId = () => page.evaluate(() => JSON.parse(sessionStorage.getItem("aegis:matchSession")!).roomId);
    const before = await roomId();
    expect(before).toBeTruthy();
    await page.keyboard.press("Escape");
    const start = scenario.errors.length;
    await server.edge.stop();
    await expect(page.getByText("Reconnecting…")).toBeVisible();
    await server.edge.start();
    await expect(page.getByText("Reconnecting…")).toHaveCount(0);
    const errors = scenario.errors.splice(start);
    expect(errors.every((message) => message === "Failed to load resource: net::ERR_CONNECTION_REFUSED")).toBe(true);
    await expect(page.getByRole("button", { name: /^End turn$/i })).toBeEnabled();
    expect(await roomId()).toBe(before);
    await target.tap();
    await expect(page.getByRole("button", { name: "Attack", exact: true })).toBeEnabled();
    await page.keyboard.press("Escape");
    await page.getByTestId("hand").getByRole("img", { name: "Angemon", exact: true }).tap();
    await expect(page.getByRole("button", { name: "Play Digimon", exact: true })).toBeEnabled();
    await page.getByRole("button", { name: "Digivolve", exact: true }).tap();
    await target.tap();
    await scenario.resolveUntil(
      (s) => s.players[0]!.battleArea.some((p) => p.topCard.cardId === "BT25-034") && !s.pendingDecision,
    );
    await scenario.healthy();
  } finally {
    await scenario.evidence(info);
    await page.close();
    await server.close();
  }
});
