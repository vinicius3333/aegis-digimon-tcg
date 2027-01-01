import { firstOpeningStep } from "@/career/boosters/firstOpeningStep";
import type { OpeningMove } from "@/career/boosters/OpeningMove";
import type { OpeningStep } from "@/career/boosters/OpeningStep";
import { PackOpeningPhase } from "@/packOpening/PackOpeningPhase";

type Params = { step: OpeningStep; move: OpeningMove; revealCounts: readonly number[] };

const { CHOOSING, CHARGING, BURST, REVEALING, SUMMARY } = PackOpeningPhase;

export function getNextOpeningStep({ step, move, revealCounts }: Params): OpeningStep {
  const { phase, current, revealed } = step;
  switch (move.type) {
    case "open": {
      if (phase !== CHOOSING.value) {
        return step;
      }
      if (move.isInstant) {
        return { ...step, phase: SUMMARY.value };
      }
      return startLot({ step: { ...step, hasScene: move.hasScene }, current: 0, revealCounts });
    }
    case "tear":
      return phase === CHARGING.value ? { ...step, phase: BURST.value } : step;
    case "advance": {
      if (phase === CHARGING.value || phase === BURST.value) {
        return revealLot({ step, current, revealCounts });
      }
      if (phase !== REVEALING.value) {
        return step;
      }
      return revealed < revealCounts[current]!
        ? { ...step, revealed: revealed + 1 }
        : startLot({ step, current: current + 1, revealCounts });
    }
    case "finish":
      return phase === CHOOSING.value ? step : { ...step, phase: SUMMARY.value };
    case "restart":
      return firstOpeningStep;
  }
}

type LotParams = { step: OpeningStep; current: number; revealCounts: readonly number[] };

function startLot({ step, current, revealCounts }: LotParams): OpeningStep {
  if (current >= revealCounts.length) {
    return { ...step, phase: SUMMARY.value };
  }
  return step.hasScene
    ? { ...step, phase: CHARGING.value, current, revealed: 0 }
    : revealLot({ step, current, revealCounts });
}

function revealLot({ step, current, revealCounts }: LotParams): OpeningStep {
  return revealCounts[current]! > 0
    ? { ...step, phase: REVEALING.value, current, revealed: 1 }
    : startLot({ step, current: current + 1, revealCounts });
}
