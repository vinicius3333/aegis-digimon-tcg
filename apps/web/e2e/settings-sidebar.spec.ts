import { expect, test } from "@playwright/test";

for (const width of [960, 1440]) {
  test(`settings navigation stays clear of the options with larger text at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(() => localStorage.setItem("aegis:textScale", "larger"));
    await page.route("**/auth/me", (route) => route.fulfill({ contentType: "application/json", body: "null" }));
    await page.goto("/settings");
    const content = await page.locator(".settings-content").boundingBox();
    for (const part of [page.locator(".settings-search"), page.locator(".settings-nav__link[aria-current]")]) {
      const box = await part.boundingBox();
      expect(box!.x + box!.width).toBeLessThan(content!.x);
    }
  });
}
