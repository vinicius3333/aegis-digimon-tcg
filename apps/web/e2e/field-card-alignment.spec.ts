import type { Locator, Page } from "@playwright/test";
import fixture from "@api-fixtures/field-card-size-by-viewport.fixture";
import { stubCardArtwork } from "@e2e/card-artwork";
import { expect, test } from "@e2e/scenario-page";

type AlignmentParams = {
  page: Page;
  alignment: string;
};

async function expectRowAlignment(groups: Locator, alignment: string) {
  await expect
    .poll(() =>
      groups.evaluateAll((cards) =>
        cards.map((card) => {
          const rect = card.getBoundingClientRect();
          const lane = card.closest(".game-battle-lane, .arena-alignment-preview__lane")!.getBoundingClientRect();
          const share = (rect.left + rect.width / 2 - lane.left) / lane.width;
          if (share < 0.3) {
            return "left";
          }
          if (share > 0.7) {
            return "right";
          }
          return "center";
        }),
      ),
    )
    .toEqual([alignment, alignment]);
}

async function chooseAlignment({ page, alignment }: AlignmentParams) {
  const menu = page.getByLabel("Match menu", { exact: true });
  if (await menu.isVisible()) {
    await menu.click();
  }
  await page.getByRole("button", { name: "Match settings", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Match settings" });
  const setting = dialog.getByRole("combobox", { name: "Field card alignment" });
  await setting.selectOption(alignment);
  await expect(setting).toHaveValue(alignment);
  const preview = dialog.locator(".arena-alignment-preview");
  await expect(preview).toBeVisible();
  await expectRowAlignment(preview.locator(".arena-alignment-preview__cards"), alignment);
  await dialog.getByRole("button", { name: "Close", exact: true }).first().click();
  await expect(dialog).toBeHidden();
}

for (const dark of [false, true]) {
  test(`aligns both support rows from match settings in ${dark ? "dark" : "light"} mode`, async ({
    page,
    scenario,
  }) => {
    await stubCardArtwork(page);
    await page.addInitScript((enabled) => localStorage.setItem("aegis:darkMode", String(enabled)), dark);
    await page.setViewportSize({ width: 1600, height: 900 });
    await scenario.openFixture(fixture);
    await scenario.idle();
    const rows = page.locator('[data-field-layout="organized"]');
    const supports = rows.locator(".game-battle-lane--support [data-field-key]");
    await expect(supports).toHaveCount(2);
    for (const viewport of [
      { width: 1600, height: 900 },
      { width: 2560, height: 1080 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(viewport);
      for (const row of await rows.all()) {
        await expect(row).toHaveAttribute("data-lanes", "stacked");
      }
      for (const alignment of ["left", "right", "center"]) {
        await chooseAlignment({ page, alignment });
        await expectRowAlignment(supports, alignment);
      }
    }
    await scenario.healthy();
  });
}
