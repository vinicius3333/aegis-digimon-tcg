import { gunzipSync, gzipSync } from "node:zlib";
import type { MatchReplay } from "@aegis/shared/replays";
import type { ReportPlayback } from "#api/bugs/ReportPlayback";
import { exportPlayerReplay } from "#api/replays/inputs/export";
import type { ReplayRecord } from "#api/replays/inputs/types";

type Params = { record: ReplayRecord };

export async function buildReportPlayback({ record }: Params): Promise<ReportPlayback> {
  const anonymous = { ...record, matchId: "" };
  const complete = await exportPlayerReplay(anonymous, { stopOnDivergence: true });
  const divergence = complete.divergences[0];
  if (!divergence) {
    return { file: new Uint8Array(complete.file), matchesRecording: true };
  }
  const foundAtInput = divergence.kind === "intent-result" || divergence.kind === "threw";
  const until = foundAtInput ? divergence.index : divergence.index - 1;
  const cut = await exportPlayerReplay(anonymous, { until });
  const replay = JSON.parse(gunzipSync(cut.file).toString("utf8")) as MatchReplay;
  const file = gzipSync(JSON.stringify({ ...replay, stoppedAtRulesChange: true } satisfies MatchReplay));
  return { file: new Uint8Array(file), matchesRecording: false };
}
