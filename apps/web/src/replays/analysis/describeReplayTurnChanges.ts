import type { Translate } from "@/i18n/translationTypes";
import type { ReplayTurnStats } from "@/replays/analysis/buildReplayAnalysis";
import { getReplayTurnChanges } from "@/replays/analysis/getReplayTurnChanges";

type Params = { turn: ReplayTurnStats; players: readonly string[]; t: Translate };

export function describeReplayTurnChanges({ turn, players, t }: Params): string {
  return getReplayTurnChanges({ turn, t })
    .map(({ seat, text }) => `${players[seat]}: ${text}`)
    .join(" · ");
}
