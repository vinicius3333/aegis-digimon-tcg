import type { OpeningMove } from "@/career/boosters/OpeningMove";
import type { OpeningStep } from "@/career/boosters/OpeningStep";
import { PackOpeningPhase } from "@/packOpening/PackOpeningPhase";

type Params = { step: OpeningStep; move: OpeningMove; cardCount: number };

const { CHOOSING, CHARGING, BURST, REVEALING, SUMMARY } = PackOpeningPhase;

export function getNextOpeningStep({ step, move, cardCount }: Params): OpeningStep {
  const { phase, first, count, current, revealed } = step;
  const summary = { ...step, phase: SUMMARY.value };
  switch (move.type) {
    case "open": {
      if (phase !== CHOOSING.value) {
        return step;
      }
      const opened = { ...step, count: move.count };
      if (move.isInstant || (!move.hasScene && move.count > 1)) {
        return { ...opened, phase: SUMMARY.value };
      }
      return move.hasScene ? { ...opened, phase: CHARGING.value } : { ...opened, phase: REVEALING.value, revealed: 1 };
    }
    case "tear":
      return phase === CHARGING.value ? { ...step, phase: BURST.value } : step;
    case "advance": {
      if (phase === REVEALING.value) {
        return revealed < cardCount ? { ...step, revealed: revealed + 1 } : summary;
      }
      if (phase !== CHARGING.value && phase !== BURST.value) {
        return step;
      }
      if (count === 1) {
        return { ...step, phase: REVEALING.value, revealed: 1 };
      }
      return current + 1 < first + count ? { ...step, phase: CHARGING.value, current: current + 1 } : summary;
    }
    case "finish":
      return phase === CHOOSING.value ? step : summary;
    case "continue": {
      const next = first + count;
      return { phase: CHOOSING.value, first: next, count: 1, current: next, revealed: 0 };
    }
  }
}
