import type { MatchReplay } from "@aegis/shared/replays";
import type { ReplayTurnStats } from "@/replays/analysis/buildReplayAnalysis";

type Params = { replay: MatchReplay; moment: ReplayTurnStats };

export function findReplayMomentCard({ replay, moment }: Params): string | undefined {
  const cards = replay.frames.slice(moment.startIndex, moment.endIndex + 1).flatMap((frame, offset) =>
    frame.events.flatMap((event) => {
      const index = moment.startIndex + offset;
      if (event.kind === "attackDeclared" && event.seat === moment.seat) {
        return [{ index, cardId: event.attackerCardId }];
      }
      if ((event.kind === "cardPlayed" || event.kind === "digivolved") && event.seat === moment.seat) {
        return [{ index, cardId: event.cardId }];
      }
      return [];
    }),
  );
  return (cards.filter((card) => card.index <= moment.peakIndex).at(-1) ?? cards[0])?.cardId;
}
