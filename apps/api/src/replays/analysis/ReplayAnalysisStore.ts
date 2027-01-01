import type { Seat } from "@aegis/shared/schema/enums";
import { ReplayAnalysisFailure } from "@aegis/shared/replays/analysis/ReplayAnalysisFailure";
import type { ReplayAnalysisReport, ReplayAnalysisResult } from "@aegis/shared/replays/analysis/ReplayAnalysisReport";
import { ReplayAnalysisStatus } from "@aegis/shared/replays/analysis/ReplayAnalysisStatus";
import type { AccountStore } from "#api/accounts/AccountStore";
import { runFriendTransaction } from "#api/friends/runFriendTransaction";
import { REPLAY_ANALYSIS_LIMITS } from "#api/replays/analysis/REPLAY_ANALYSIS_LIMITS";

type ReplayRow = { id: string; viewer_seat: Seat; match_log_id: string | null };
type AnalysisRow = {
  status: ReplayAnalysisStatus;
  failure: ReplayAnalysisFailure | null;
  rated_decisions: number;
  total_decisions: number;
  result: ReplayAnalysisResult | null;
  updated_at: string;
};

export type AnalyzableReplay = { replayId: string; seat: Seat; matchLogId?: string };
export type ReplayAnalysisProgress = { replayId: string; ratedDecisions: number; totalDecisions: number };
export type ClaimReplayAnalysisResult = "claimed" | "unchanged" | "job_in_progress" | "daily_limit";

type FindReplayParams = { accountId: string; matchId: string };
type ReplayParams = { replayId: string; now?: number };
type ClaimParams = ReplayParams & { accountId: string };
type SaveProgressParams = ReplayAnalysisProgress & { status: ReplayAnalysisStatus; now?: number };
type CompleteParams = ReplayAnalysisProgress & { result: ReplayAnalysisResult; now?: number };
type FailParams = ReplayParams & { failure: ReplayAnalysisFailure };

const DAY_MS = 24 * 60 * 60_000;
const ACTIVE = "status IN ('queued','running')";

function toReport(row: AnalysisRow, now: number): ReplayAnalysisReport {
  const isActive = Object.values(ReplayAnalysisStatus).some((entry) => entry.value === row.status && entry.isActive);
  const progress = { ratedDecisions: row.rated_decisions, totalDecisions: row.total_decisions };
  if (isActive && Number(row.updated_at) < now - REPLAY_ANALYSIS_LIMITS.staleMs) {
    return {
      ...progress,
      status: ReplayAnalysisStatus.FAILED.value,
      failure: ReplayAnalysisFailure.INTERRUPTED.value,
    };
  }
  return {
    ...progress,
    status: row.status,
    ...(row.failure === null ? {} : { failure: row.failure }),
    ...(row.result === null ? {} : { result: row.result }),
  };
}

function canStart(report: ReplayAnalysisReport | undefined): boolean {
  if (report === undefined) {
    return true;
  }
  return Object.values(ReplayAnalysisFailure).some((entry) => entry.value === report.failure && entry.canRetry);
}

export class ReplayAnalysisStore {
  constructor(private readonly accounts: AccountStore) {}

  async findReplay({ accountId, matchId }: FindReplayParams): Promise<AnalyzableReplay | undefined> {
    await this.accounts.ensureReady();
    const { rows } = await this.accounts.pool.query<ReplayRow>(
      `SELECT id, viewer_seat, match_log_id FROM account_replays
       WHERE account_id=$1 AND match_id=$2 AND viewer_seat IN (0,1) ORDER BY viewer_seat LIMIT 1`,
      [accountId, matchId],
    );
    const row = rows[0];
    return row === undefined
      ? undefined
      : {
          replayId: row.id,
          seat: row.viewer_seat,
          ...(row.match_log_id === null ? {} : { matchLogId: row.match_log_id }),
        };
  }

  async findReport({ replayId, now = Date.now() }: ReplayParams): Promise<ReplayAnalysisReport | undefined> {
    await this.accounts.ensureReady();
    const { rows } = await this.accounts.pool.query<AnalysisRow>("SELECT * FROM replay_analyses WHERE replay_id=$1", [
      replayId,
    ]);
    return rows[0] === undefined ? undefined : toReport(rows[0], now);
  }

  async claim({ accountId, replayId, now = Date.now() }: ClaimParams): Promise<ClaimReplayAnalysisResult> {
    return runFriendTransaction({
      accounts: this.accounts,
      accountIds: [accountId],
      run: async (client) => {
        const existing = (
          await client.query<AnalysisRow>("SELECT * FROM replay_analyses WHERE replay_id=$1", [replayId])
        ).rows[0];
        if (!canStart(existing && toReport(existing, now))) {
          return "unchanged";
        }
        const active = await client.query(
          `SELECT 1 FROM replay_analyses WHERE account_id=$1 AND replay_id<>$2 AND ${ACTIVE} AND updated_at >= $3`,
          [accountId, replayId, now - REPLAY_ANALYSIS_LIMITS.staleMs],
        );
        if (active.rows.length >= REPLAY_ANALYSIS_LIMITS.activeReplaysPerAccount) {
          return "job_in_progress";
        }
        const recent = await client.query(
          "SELECT 1 FROM replay_analyses WHERE account_id=$1 AND replay_id<>$2 AND requested_at > $3",
          [accountId, replayId, now - DAY_MS],
        );
        if (recent.rows.length >= REPLAY_ANALYSIS_LIMITS.dailyReplaysPerAccount) {
          return "daily_limit";
        }
        await client.query(
          `INSERT INTO replay_analyses (replay_id,account_id,status,requested_at,updated_at)
           VALUES ($1,$2,$3,$4,$4)
           ON CONFLICT (replay_id) DO UPDATE SET status=EXCLUDED.status, failure=NULL, rated_decisions=0,
             total_decisions=0, result=NULL, requested_at=EXCLUDED.requested_at, updated_at=EXCLUDED.updated_at`,
          [replayId, accountId, ReplayAnalysisStatus.QUEUED.value, now],
        );
        return "claimed";
      },
    });
  }

  async saveProgress({
    replayId,
    status,
    ratedDecisions,
    totalDecisions,
    now = Date.now(),
  }: SaveProgressParams): Promise<void> {
    await this.accounts.pool.query(
      `UPDATE replay_analyses SET status=$2, rated_decisions=$3, total_decisions=$4, updated_at=$5
       WHERE replay_id=$1 AND ${ACTIVE}`,
      [replayId, status, ratedDecisions, totalDecisions, now],
    );
  }

  async complete({
    replayId,
    result,
    ratedDecisions,
    totalDecisions,
    now = Date.now(),
  }: CompleteParams): Promise<void> {
    await this.accounts.pool.query(
      `UPDATE replay_analyses SET status=$2, result=$3, rated_decisions=$4, total_decisions=$5, updated_at=$6
       WHERE replay_id=$1 AND ${ACTIVE}`,
      [replayId, ReplayAnalysisStatus.COMPLETED.value, JSON.stringify(result), ratedDecisions, totalDecisions, now],
    );
  }

  async fail({ replayId, failure, now = Date.now() }: FailParams): Promise<void> {
    await this.accounts.pool.query(
      `UPDATE replay_analyses SET status=$2, failure=$3, updated_at=$4 WHERE replay_id=$1 AND ${ACTIVE}`,
      [replayId, ReplayAnalysisStatus.FAILED.value, failure, now],
    );
  }
}
