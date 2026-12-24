import type { MatchReplay } from "@aegis/shared/replays";
import { replayDecisionSeat } from "@aegis/shared/replays/replayDecisionSeat";
import type { Translate } from "@/i18n/translationTypes";
import { describeReplayDecision } from "@/replays/decisions/describeReplayDecision";
import type { ReplayDecisionLogEntry } from "@/replays/decisions/ReplayDecisionLogEntry";

type Params = {
  replay: MatchReplay;
  getCardName: (cardId: string) => string;
  t: Translate;
};

export function buildReplayDecisionLogEntries({ replay, getCardName, t }: Params): ReplayDecisionLogEntry[][] {
  let lastSeq = 0;
  return replay.frames.map((frame, index) => {
    const states = [replay.frames[Math.max(0, index - 1)]!.state, frame.state];
    const entries = (frame.decisions ?? []).map((decision, position): ReplayDecisionLogEntry => {
      const seat = replayDecisionSeat(decision);
      const playerName = replay.players[seat] ?? "";
      const description = describeReplayDecision({ decision, states, getCardName, t });
      const { question, answer, cardIds, choices, list, fullEffect, notChosen = [] } = description;
      return {
        id: `decision-${index}-${position}`,
        seq: lastSeq + (position + 1) / 100,
        turnCount: frame.state.turnCount,
        turnSeat: frame.state.turnSeat,
        phase: frame.state.phase,
        actorSeat: seat,
        kind: seat === replay.viewerSeat ? "you" : "opp",
        text: t("replay.decision.logLine", { name: playerName, question, answer }).trim(),
        cardIds,
        playerName,
        question,
        choices,
        fullEffect,
        notChosen,
        ...(list ? { list } : {}),
      };
    });
    for (const event of frame.events) lastSeq = Math.max(lastSeq, event.seq);
    return entries;
  });
}
