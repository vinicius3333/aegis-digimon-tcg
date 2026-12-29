import type { OpeningStep } from "@/career/boosters/OpeningStep";
import { PackOpeningPhase } from "@/packOpening/PackOpeningPhase";

export const firstOpeningStep: OpeningStep = {
  phase: PackOpeningPhase.CHOOSING.value,
  first: 0,
  count: 1,
  current: 0,
  revealed: 0,
};
