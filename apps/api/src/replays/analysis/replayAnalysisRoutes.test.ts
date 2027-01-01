import { randomUUID } from "node:crypto";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import express from "express";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReplayAnalysisReport } from "@aegis/shared/replays/analysis/ReplayAnalysisReport";
import { AccountStore } from "#api/accounts/AccountStore";
import { createMemoryPool } from "#api/db/memoryPool.fixture";
import { installReplayAnalysisRoutes } from "#api/replays/analysis/installReplayAnalysisRoutes";
import { REPLAY_ANALYSIS_LIMITS } from "#api/replays/analysis/REPLAY_ANALYSIS_LIMITS";
import { ReplayAnalysisStore } from "#api/replays/analysis/ReplayAnalysisStore";
import type { ReplayAnalyzer } from "#api/replays/analysis/ReplayAnalyzer";
import { matchReplayLogPath } from "#api/replays/inputs/matchReplayLogPath";
import { ReplayLibrary } from "#api/replays/ReplayLibrary";

type Player = { id: string; cookie: string };
type RecordParams = { owner: Player; viewerSeat?: 0 | 1 | -1; matchLogId?: string; hasLog?: boolean };
type RequestParams = { player?: Player; matchId: string; method?: "GET" | "POST" };

let accounts: AccountStore;
let library: ReplayLibrary;
let store: ReplayAnalysisStore;
let analyzer: { isFull: boolean; start: ReturnType<typeof vi.fn<ReplayAnalyzer["start"]>> };
let logDirectory: string;
let url: string;
let close: () => Promise<void>;

beforeEach(async () => {
  accounts = new AccountStore(createMemoryPool());
  library = new ReplayLibrary(accounts);
  store = new ReplayAnalysisStore(accounts);
  analyzer = { isFull: false, start: vi.fn<ReplayAnalyzer["start"]>() };
  logDirectory = await mkdtemp(join(tmpdir(), "aegis-analysis-"));
  const app = express();
  installReplayAnalysisRoutes({
    app,
    store,
    analyzer,
    logDirectory,
    session: (req) => accounts.session(req.headers.cookie?.split("=")[1]),
  });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  close = () => new Promise<void>((resolve) => server.close(() => resolve()));
});

afterEach(async () => {
  await close();
  await accounts.close();
  await rm(logDirectory, { recursive: true, force: true });
});

async function signIn(name: string): Promise<Player> {
  const account = await accounts.accountForIdentity("discord", name, name);
  return { id: account.id, cookie: `aegis_session=${(await accounts.issueSession(account)).id}` };
}

async function recordReplay({ owner, viewerSeat = 1, matchLogId = randomUUID(), hasLog = true }: RecordParams) {
  const matchId = randomUUID();
  const replayId = await library.record(
    owner.id,
    {
      kind: "ready",
      data: Buffer.from("gzip bytes").toString("base64"),
      viewerSeat,
      summary: {
        id: matchId,
        players: ["Ana", "Bo"],
        winnerSeat: 0,
        frameCount: 10,
        startedAt: 1,
        finishedAt: 2,
        mode: "casual",
      },
    },
    { playerAccountIds: [null, owner.id], matchLogId },
  );
  if (hasLog) {
    const path = matchReplayLogPath({ logDirectory, matchId: matchLogId })!;
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, "{}\n");
  }
  return { matchId, replayId, matchLogId };
}

async function request({ player, matchId, method = "GET" }: RequestParams) {
  const response = await fetch(`${url}/replays/analysis/${matchId}`, {
    method,
    headers: player === undefined ? {} : { cookie: player.cookie },
  });
  return { status: response.status, body: (await response.json()) as ReplayAnalysisReport & { error?: string } };
}

describe("replay analysis routes", () => {
  it("queues the caller's own seat once and reports the finished ratings", async () => {
    const ana = await signIn("ana");
    const { matchId, replayId, matchLogId } = await recordReplay({ owner: ana });
    expect((await request({ player: ana, matchId })).body.status).toBe("available");

    const started = await request({ player: ana, matchId, method: "POST" });
    expect(started).toMatchObject({ status: 202, body: { status: "queued" } });
    await request({ player: ana, matchId, method: "POST" });
    expect(analyzer.start.mock.calls).toEqual([[{ replayId, matchLogId, seat: 1 }]]);

    await store.saveProgress({ replayId, status: "running", ratedDecisions: 1, totalDecisions: 2 });
    expect((await request({ player: ana, matchId })).body).toEqual({
      status: "running",
      ratedDecisions: 1,
      totalDecisions: 2,
    });

    const result = { decisions: [], advantage: [{ stateVersion: 3, value: 0.6 }] };
    await store.complete({ replayId, ratedDecisions: 2, totalDecisions: 2, result });
    await store.saveProgress({ replayId, status: "running", ratedDecisions: 0, totalDecisions: 2 });
    expect((await request({ player: ana, matchId })).body).toMatchObject({ status: "completed", result });
  });

  it("keeps other players, guests and spectators out", async () => {
    const [ana, bo] = [await signIn("ana"), await signIn("bo")];
    const { matchId } = await recordReplay({ owner: ana });
    const watched = await recordReplay({ owner: bo, viewerSeat: -1 });

    expect((await request({ matchId })).status).toBe(401);
    expect((await request({ player: bo, matchId })).body.status).toBe("unavailable");
    expect((await request({ player: bo, matchId, method: "POST" })).status).toBe(410);
    expect((await request({ player: bo, matchId: watched.matchId, method: "POST" })).status).toBe(410);
    expect(analyzer.start).not.toHaveBeenCalled();
  });

  it("is unavailable once the match log is gone, but keeps a finished result", async () => {
    const ana = await signIn("ana");
    const expired = await recordReplay({ owner: ana, hasLog: false });
    expect((await request({ player: ana, matchId: expired.matchId })).body.status).toBe("unavailable");
    expect((await request({ player: ana, matchId: expired.matchId, method: "POST" })).status).toBe(410);

    const { matchId, replayId } = await recordReplay({ owner: ana });
    await request({ player: ana, matchId, method: "POST" });
    await store.complete({ replayId, ratedDecisions: 0, totalDecisions: 0, result: { decisions: [], advantage: [] } });
    await rm(logDirectory, { recursive: true, force: true });
    expect((await request({ player: ana, matchId })).body.status).toBe("completed");
  });

  it("limits one replay at a time, a daily total and the server queue", async () => {
    const ana = await signIn("ana");
    const first = await recordReplay({ owner: ana });
    const second = await recordReplay({ owner: ana });
    await request({ player: ana, matchId: first.matchId, method: "POST" });
    expect(await request({ player: ana, matchId: second.matchId, method: "POST" })).toMatchObject({
      status: 409,
      body: { error: "job_in_progress" },
    });

    await store.fail({ replayId: first.replayId, failure: "rulesChanged" });
    for (let index = 1; index < REPLAY_ANALYSIS_LIMITS.dailyReplaysPerAccount; index++) {
      const { replayId } = await recordReplay({ owner: ana, hasLog: false });
      expect(await store.claim({ accountId: ana.id, replayId })).toBe("claimed");
      await store.fail({ replayId, failure: "rulesChanged" });
    }
    expect(await request({ player: ana, matchId: second.matchId, method: "POST" })).toMatchObject({
      status: 429,
      body: { error: "daily_limit" },
    });

    analyzer.isFull = true;
    const bo = await signIn("bo");
    const waiting = await recordReplay({ owner: bo });
    expect(await request({ player: bo, matchId: waiting.matchId, method: "POST" })).toMatchObject({
      status: 503,
      body: { error: "queue_full" },
    });
  });

  it("lets a player retry an interrupted replay but not one the rules left behind", async () => {
    const ana = await signIn("ana");
    const { matchId, replayId } = await recordReplay({ owner: ana });
    const startedAt = Date.now() - REPLAY_ANALYSIS_LIMITS.staleMs - 1;
    await store.claim({ accountId: ana.id, replayId, now: startedAt });
    expect((await request({ player: ana, matchId })).body).toMatchObject({ status: "failed", failure: "interrupted" });

    await request({ player: ana, matchId, method: "POST" });
    expect(analyzer.start).toHaveBeenCalledTimes(1);

    await store.fail({ replayId, failure: "rulesChanged" });
    const refused = await request({ player: ana, matchId, method: "POST" });
    expect(refused.body).toMatchObject({ status: "failed", failure: "rulesChanged" });
    expect(analyzer.start).toHaveBeenCalledTimes(1);
  });
});
