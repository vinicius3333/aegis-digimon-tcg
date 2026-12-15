import { decodeReplayFrames } from "@aegis/shared/replays/decodeReplayFrames";
import { gunzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { startSocialBrowserServer } from "./startSocialBrowserServer";
import { FriendStore } from "../../api/dist/friends/FriendStore.js";

for (const width of [390, 1440]) {
  for (const dark of [false, true]) {
    test(`a friend challenge opens the private match at ${width}px in ${dark ? "dark" : "light"} mode`, async ({
      browser,
    }) => {
      const server = await startSocialBrowserServer();
      const contexts = [];
      try {
        const first = await server.accounts.accountForIdentity("email", "host@test.invalid", "Challenge Host");
        const second = await server.accounts.accountForIdentity("email", "guest@test.invalid", "Challenge Guest");
        const watcher = await server.accounts.accountForIdentity("email", "watcher@test.invalid", "Friendly Watcher");
        const friends = new FriendStore(server.accounts);
        for (const account of [first, second]) {
          await server.accounts.updatePreferences(account.id, {
            spectatorAccess: "friends",
            hideIdentityFromSpectators: account.id === first.id,
          });
          await friends.request({ accountId: watcher.id, displayName: account.displayName });
          await friends.accept({ accountId: account.id, otherId: watcher.id });
        }
        await friends.request({ accountId: first.id, displayName: second.displayName });
        await friends.accept({ accountId: second.id, otherId: first.id });
        const players = [];
        for (const account of [first, second, watcher]) {
          const session = await server.accounts.issueSession(account);
          const context = await browser.newContext({ viewport: { width, height: 1000 } });
          contexts.push(context);
          await context.addCookies([{ name: "aegis_session", value: session.id, domain: "127.0.0.1", path: "/" }]);
          await context.addInitScript((darkMode) => {
            localStorage.setItem("aegis:locale", "en");
            localStorage.setItem("aegis:darkMode", String(darkMode));
          }, dark);
          players.push(await context.newPage());
        }
        await Promise.all(
          players.map(async (page) => {
            await page.goto(`http://127.0.0.1:${process.env.AEGIS_E2E_WEB_PORT ?? 4175}/friends`, {
              waitUntil: "domcontentloaded",
            });
            await expect(page.getByRole("main").getByText("Connected to friends", { exact: true })).toBeVisible();
          }),
        );
        const [host, guest, spectator] = players;
        if (host === undefined || guest === undefined || spectator === undefined) {
          throw new Error("Expected host, guest and spectator browser pages");
        }
        await host.bringToFront();
        await expect(host.getByRole("main").getByText("Online", { exact: true })).toHaveCount(2);
        await host.screenshot({
          path: fileURLToPath(
            new URL(
              `../../../.local/validation/phase2-friends-${width}-${dark ? "dark" : "light"}.png`,
              import.meta.url,
            ),
          ),
        });
        await host
          .getByRole("listitem")
          .filter({ hasText: "Challenge Guest" })
          .getByRole("button", { name: "Challenge", exact: true })
          .click();
        await expect(host.getByRole("status").filter({ hasText: "Challenge Challenge Guest" })).toBeVisible();
        const [creation] = await Promise.all([
          host.waitForResponse((response) => new URL(response.url()).pathname === "/matchmake/create/aegis_private"),
          host.getByRole("button", { name: /^create room$/i }).click(),
        ]);
        expect(creation.ok()).toBe(true);
        await expect(host.getByRole("button", { name: /^Room code / })).toBeVisible();
        await guest.bringToFront();
        await expect(guest.getByText("Challenge Host invited you to a match", { exact: true })).toBeVisible();
        await guest.screenshot({
          path: fileURLToPath(
            new URL(
              `../../../.local/validation/phase2-invite-${width}-${dark ? "dark" : "light"}.png`,
              import.meta.url,
            ),
          ),
        });
        expect(await guest.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        const [admission] = await Promise.all([
          guest.waitForResponse((response) => new URL(response.url()).pathname.startsWith("/matchmake/joinById/")),
          guest.getByRole("button", { name: "Join match", exact: true }).click(),
        ]);
        expect(admission.ok()).toBe(true);
        await expect(host).toHaveURL(/\/play\/game$/);
        await expect(guest).toHaveURL(/\/play\/game$/);
        await expect(guest.getByRole("button", { name: "Challenge Host", exact: true })).toBeVisible();
        await expect(host.getByRole("button", { name: "Challenge Guest", exact: true })).toBeVisible();
        await spectator.bringToFront();
        const [reservation] = await Promise.all([
          spectator.waitForResponse(
            (response) =>
              new URL(response.url()).pathname === "/spectate/friend" && response.request().method() === "POST",
          ),
          spectator
            .getByRole("main")
            .getByRole("listitem")
            .filter({ hasText: "Challenge Guest" })
            .getByRole("button", { name: "Watch", exact: true })
            .click(),
        ]);
        expect(reservation.status()).toBe(200);
        await expect(spectator).toHaveURL(/\/play\/game$/);
        await expect(spectator.locator('[data-spectator="true"]')).toBeVisible();
        await expect(spectator.getByRole("button", { name: "Keep hand", exact: true })).toHaveCount(0);
        await expect(spectator.getByRole("button", { name: "Challenge Host", exact: true })).toHaveCount(0);
        await Promise.all(
          [host, guest].map((page) => page.getByRole("button", { name: "Keep hand", exact: true }).click()),
        );
        if (width < 600) {
          await host.getByLabel("Match menu", { exact: true }).click();
        }
        await host.getByRole("button", { name: "Surrender", exact: true }).click();
        await host
          .getByRole("dialog", { name: "Surrender this match?" })
          .getByRole("button", { name: "Surrender", exact: true })
          .click();
        const readSavedReplay = async () => {
          return spectator.evaluate(async () => {
            const { unsyncedLocalReplays } = await import("/src/replays/local.ts");
            return (await unsyncedLocalReplays()).find((replay: { viewerSeat: number }) => replay.viewerSeat === -1);
          });
        };
        await expect.poll(async () => Boolean((await readSavedReplay())?.indexId)).toBe(true);
        const saved = await readSavedReplay();
        if (saved === undefined) {
          throw new Error("Expected the saved spectator replay");
        }
        const replay = JSON.parse(gunzipSync(Buffer.from(saved.data, "base64")).toString());
        expect(replay.viewerSeat).toBe(-1);
        expect(replay.players).not.toContain("Challenge Host");
        const guestSeat = replay.players.indexOf("Challenge Guest");
        expect(replay.visibleHandSeats).toEqual([guestSeat]);
        for (const frame of decodeReplayFrames(replay.frames)) {
          const hiddenPlayer = frame.state.players[1 - guestSeat];
          if (hiddenPlayer === undefined) {
            throw new Error("Expected the hidden replay player");
          }
          expect(hiddenPlayer.hand).toEqual([]);
        }
        expect(
          (
            await server.accounts.pool.query("SELECT viewer_seat FROM account_replays WHERE id=$1 AND account_id=$2", [
              saved.indexId,
              watcher.id,
            ])
          ).rows,
        ).toEqual([{ viewer_seat: -1 }]);
      } finally {
        try {
          await Promise.all(contexts.map((context) => context.close()));
        } finally {
          await server.close();
        }
      }
    });
  }
}
