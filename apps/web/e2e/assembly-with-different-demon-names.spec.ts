import { test, expect } from "@e2e/scenario-page";
import { stubCardArtwork } from "@e2e/card-artwork";
import fixture from "@api-fixtures/assembly-with-different-demon-names.fixture";

test("Ogudomon assembles different names, uses their colors and plays a Demon Lord from trash on deletion", async ({
  scenario,
  page,
}) => {
  await stubCardArtwork(page);
  const refs = await scenario.openFixture(fixture, "normal", "none");
  await scenario.resolveUntil((state) => state.phase === "Main" && !state.pendingDecision);
  await scenario.play("Ogudomon", "Digimon");
  const panel = page.getByRole("dialog", { name: "＜Assembly＞ Ogudomon", exact: true });
  const copies = panel.getByRole("button", { name: "Creepymon (trash)", exact: true });
  await copies.first().click();
  await expect(copies.last()).toBeDisabled();
  const confirm = panel.getByRole("button", { name: "Assembly (7 cards)", exact: true });
  for (const name of ["DemiDevimon", "Vilemon", "Impmon", "Ai & Mako", "Seventh Full Cluster", "Lilithmon"]) {
    await expect(confirm).toBeDisabled();
    await panel
      .getByRole("button", { name: `${name} (trash)`, exact: true })
      .first()
      .click();
  }
  await confirm.click();
  const highlight = page.getByRole("dialog", { name: "Ogudomon · effect" }).locator(".decision-overlay__effect-step");
  await expect(highlight).toHaveText(/^If there's black [^.]*De-Digivolve 4[^.]*1 of their Digimon\.$/);
  await page.getByRole("button", { name: "4 cards", exact: true }).click();
  await expect(highlight).toHaveText("If green, this Digimon may battle 1 of their Digimon.");
  await page.getByRole("button", { name: "No, decline", exact: true }).click();
  await scenario.resolveUntil((state) => state.pendingDecision?.kind === "chooseTargets");
  const state = await scenario.snapshot();
  expect(state.players[1]!.securityCount).toBe(2);
  expect(state.players[0]!.battleArea).toHaveLength(1);
  const ogudomon = state.players[0]!.battleArea[0]!;
  expect(ogudomon.topCard.instanceId).toBe(refs.instanceId("ogudomon"));
  expect(ogudomon.stack).toHaveLength(7);
  expect(ogudomon.stack.map(({ instanceId }) => instanceId)).toEqual(
    expect.arrayContaining([refs.instanceId("option"), refs.instanceId("tamer")]),
  );
  expect(state.memory).toBe(0);
  await page.getByRole("button", { name: /^Ogudomon, / }).click();
  await page.getByRole("button", { name: "Confirm targets", exact: true }).click();
  const selection = page.getByRole("dialog", { name: /Ogudomon/ });
  await expect(selection).toContainText(
    "[On Deletion] You may play or use 1 [Seven Great Demon Lords] trait card from your trash without paying the cost.",
  );
  await selection
    .getByRole("button", { name: /^Lilithmon\b/ })
    .first()
    .click();
  await selection.getByRole("button", { name: "Confirm targets", exact: true }).click();
  await scenario.resolveUntil(
    (current) => !current.pendingDecision && current.players[0]!.battleArea[0]?.topCard.cardId === "BT3-091",
  );
  expect((await scenario.snapshot()).memory).toBe(0);
  await scenario.healthy();
});
