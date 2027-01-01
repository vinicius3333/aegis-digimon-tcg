import { access } from "node:fs/promises";
import type { Express, NextFunction, Request, Response } from "express";
import { isReplayMatchId } from "@aegis/shared/replays/annotations/isReplayMatchId";
import type { ReplayAnalysisReport } from "@aegis/shared/replays/analysis/ReplayAnalysisReport";
import { ReplayAnalysisStatus } from "@aegis/shared/replays/analysis/ReplayAnalysisStatus";
import type { AuthSession } from "#api/accounts/AccountStore";
import { tokenBucketLimiter } from "#api/http/rateLimit";
import type { AnalyzableReplay, ReplayAnalysisStore } from "#api/replays/analysis/ReplayAnalysisStore";
import type { ReplayAnalyzer } from "#api/replays/analysis/ReplayAnalyzer";
import { matchReplayLogPath } from "#api/replays/inputs/matchReplayLogPath";

type Params = {
  app: Express;
  store: Pick<ReplayAnalysisStore, "findReplay" | "findReport" | "claim">;
  analyzer: Pick<ReplayAnalyzer, "isFull" | "start">;
  logDirectory: string;
  session: (req: Request) => Promise<AuthSession | undefined>;
};
type Context = { res: Response; accountId: string; matchId: string };

const CLAIM_REFUSAL_STATUS = { job_in_progress: 409, daily_limit: 429 } as const;

export function installReplayAnalysisRoutes({ app, store, analyzer, logDirectory, session }: Params): void {
  const reads = tokenBucketLimiter({ capacity: 60, refillMs: 1000 });
  const starts = tokenBucketLimiter({ capacity: 5, refillMs: 60_000 });

  const route =
    (work: (context: Context) => Promise<void>) => async (req: Request, res: Response, next: NextFunction) => {
      res.setHeader("Cache-Control", "private, no-store");
      try {
        const accountId = (await session(req))?.account.id;
        if (accountId === undefined) {
          res.status(401).json({ error: "authentication_required" });
          return;
        }
        if (!reads(accountId)) {
          res.status(429).json({ error: "too_many_requests" });
          return;
        }
        const matchId = String(req.params.matchId ?? "");
        if (!isReplayMatchId(matchId)) {
          res.sendStatus(404);
          return;
        }
        await work({ res, accountId, matchId });
      } catch (error) {
        next(error);
      }
    };

  async function findReadableLog(replay: AnalyzableReplay | undefined): Promise<string | undefined> {
    const matchLogId = replay?.matchLogId;
    const path = matchLogId === undefined ? undefined : matchReplayLogPath({ logDirectory, matchId: matchLogId });
    if (path === undefined) {
      return undefined;
    }
    try {
      await access(path);
      return matchLogId;
    } catch {
      return undefined;
    }
  }

  async function getReport(replay: AnalyzableReplay | undefined): Promise<ReplayAnalysisReport> {
    const saved = replay === undefined ? undefined : await store.findReport({ replayId: replay.replayId });
    if (saved !== undefined) {
      return saved;
    }
    const isReadable = (await findReadableLog(replay)) !== undefined;
    return {
      status: isReadable ? ReplayAnalysisStatus.AVAILABLE.value : ReplayAnalysisStatus.UNAVAILABLE.value,
      ratedDecisions: 0,
      totalDecisions: 0,
    };
  }

  app.get(
    "/replays/analysis/:matchId",
    route(async ({ res, accountId, matchId }) => {
      res.json(await getReport(await store.findReplay({ accountId, matchId })));
    }),
  );

  app.post(
    "/replays/analysis/:matchId",
    route(async ({ res, accountId, matchId }) => {
      const replay = await store.findReplay({ accountId, matchId });
      const matchLogId = await findReadableLog(replay);
      if (replay === undefined || matchLogId === undefined) {
        res.status(410).json({ error: "record_unavailable" });
        return;
      }
      if (!starts(accountId)) {
        res.status(429).json({ error: "too_many_requests" });
        return;
      }
      if (analyzer.isFull) {
        res.status(503).json({ error: "queue_full" });
        return;
      }
      const claim = await store.claim({ accountId, replayId: replay.replayId });
      if (claim === "job_in_progress" || claim === "daily_limit") {
        res.status(CLAIM_REFUSAL_STATUS[claim]).json({ error: claim });
        return;
      }
      if (claim === "claimed") {
        analyzer.start({ replayId: replay.replayId, matchLogId, seat: replay.seat });
      }
      res.status(202).json(await getReport(replay));
    }),
  );
}
