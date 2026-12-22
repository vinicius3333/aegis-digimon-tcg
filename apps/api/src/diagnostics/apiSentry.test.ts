import { createApiSentry } from "#api/diagnostics/createApiSentry";
import { createServer } from "node:http";
import { once } from "node:events";
import { expect, it, vi } from "vitest";

it("sends sanitized errors and reports confirmed connection incidents", async () => {
  const bodies: string[] = [];
  const server = createServer((req, res) => {
    let body = "";
    req.setEncoding("utf8");
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {
      bodies.push(body);
      res.end("{}");
    });
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("Missing port");
    }
    const apiSentry = createApiSentry(`http://example@127.0.0.1:${address.port}/1`);
    vi.stubEnv("AEGIS_REVISION", "test-release");
    const error = new TypeError("private-player");
    error.stack = "TypeError: private-player\n    at run (/home/private-player/game.js:21:9)";
    apiSentry.capture({
      args: ["[engine] private-player", error, { token: "private-player" }],
      roomId: "room-1",
      matchId: "00000001-0000-4000-8000-000000000000",
    });
    apiSentry.capture({ args: ["[engine] private-player", error] });
    await apiSentry.flush();
    expect(bodies).toHaveLength(1);
    expect(bodies[0]).toContain("game.js");
    expect(bodies[0]).toContain("room-1");
    expect(bodies[0]).toContain("test-release");
    expect(bodies[0]).not.toContain("private-player");
    apiSentry.reportIncident();
    await apiSentry.flush();
    expect(bodies).toHaveLength(2);
    expect(bodies[1]).toContain("connection_drop_burst");
    apiSentry.reportSeatRejection({
      reason: "illegal deck: EX14-077 is not released yet and is only legal in beta battle mode",
      clientRevision: "abc123",
      betaBattleRoom: false,
      roomId: "room-2",
    });
    apiSentry.reportSeatRejection({
      reason: "illegal deck: EX14-077 is not released yet and is only legal in beta battle mode",
      clientRevision: "abc123",
      betaBattleRoom: false,
      roomId: "room-3",
    });
    await apiSentry.flush();
    expect(bodies).toHaveLength(3);
    expect(bodies[2]).toContain("seat_rejected");
    expect(bodies[2]).toContain("abc123");
    expect(bodies[2]).toContain("EX14-077");
    expect(bodies[2]).toContain(
      '"reason":"illegal deck: <card> is not released yet and is only legal in beta battle mode"',
    );
    for (let repeat = 0; repeat < 2; repeat += 1) {
      apiSentry.reportExpiredReconnect({
        closeCode: 1006,
        offlineMs: 61_000,
        graceSeconds: 60,
        matchStarted: true,
        vsBot: false,
        roomId: "room-4",
        matchId: "00000001-0000-4000-8000-000000000000",
      });
    }
    await apiSentry.flush();
    expect(bodies).toHaveLength(4);
    expect(bodies[3]).toContain("reconnect_expired");
    expect(bodies[3]).toContain('"close_code":"1006"');
    expect(bodies[3]).toContain('"offlineMs":61000');
  } finally {
    server.close();
    server.closeAllConnections();
    vi.unstubAllEnvs();
  }
});
