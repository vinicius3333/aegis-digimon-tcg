import { expect, test } from "@playwright/test";

const edgePort = process.env.AEGIS_E2E_EDGE_PORT ?? "2569";
const productIds = ["BT4", "BT5", "BT01-03-V1", "BT01-03-V1.5", "BT6", "EX1", "BT7", "BT8"];
const account = {
  id: "tamer",
  displayName: "Tamer",
  avatarUrl: null,
  avatarId: null,
  avatarSource: "digimon",
  roles: [],
  isAdmin: false,
  discordLinked: false,
  matchmakingCooldownUntil: null,
};

test.use({ hasTouch: true, reducedMotion: "reduce", viewport: { width: 412, height: 824 } });

for (const locale of ["en", "pt-BR"]) {
  for (const productCount of [1, 4, 8]) {
    test(`boosters panel fits the phone holding ${productCount} kinds of pack in ${locale}`, async ({
      page,
      baseURL,
    }) => {
      const packs = Object.fromEntries(productIds.slice(0, productCount).map((id) => [id, 2]));
      const career = {
        profile: {
          starters: ["agumon"],
          bits: 30000,
          data: 140,
          victories: [],
          goals: [],
          collection: { cards: {}, packs, decks: [] },
          missions: [],
          choice: null,
          lastReward: null,
          mergedSeason: null,
          lastMatch: null,
          challenges: [],
        },
        league: { season: 1, week: 1, endsAt: Date.now() + 864e5, entry: null, standings: [] },
      };
      await page.addInitScript((language) => localStorage.setItem("aegis:locale", language), locale);
      await page.route(`http://127.0.0.1:${edgePort}/**`, (route) => {
        const headers = {
          "access-control-allow-origin": baseURL!,
          "access-control-allow-credentials": "true",
          "access-control-allow-headers": "content-type",
          "access-control-allow-methods": "GET,POST,PUT,PATCH",
        };
        const path = new URL(route.request().url()).pathname;
        if (path.endsWith("/auth/me")) return route.fulfill({ json: account, headers });
        if (path.endsWith("/account/decks")) return route.fulfill({ json: [], headers });
        if (path.endsWith("/career")) return route.fulfill({ json: career, headers });
        return route.fulfill({ status: 404, json: { error: "off" }, headers });
      });
      await page.goto("/career/boosters");

      const panel = page.locator(".career-desk__window");
      const strip = page.locator(".career-pack-switcher");
      await expect(strip.getByRole("button")).toHaveCount(productCount);
      for (const width of [320, 360, 412]) {
        await page.setViewportSize({ width, height: width * 2 });
        for (const part of [panel, ...(await page.locator(".career-desk__actions > button").all())]) {
          await expect(part).toBeInViewport({ ratio: 1 });
        }
        const pack = (await page.locator(".career-stage-pack__slide").boundingBox())!;
        expect(Math.abs(pack.x + pack.width / 2 - width / 2)).toBeLessThan(2);
        if (productCount === productIds.length) {
          await strip.getByRole("button").last().scrollIntoViewIfNeeded();
          await expect(strip.getByRole("button").last()).toBeInViewport({ ratio: 1 });
          await expect(panel).toBeInViewport({ ratio: 1 });
        }
      }
    });
  }
}
