import type { OpeningStep } from "@/career/boosters/OpeningStep";
import { PackOpeningPhase } from "@/packOpening/PackOpeningPhase";

export const firstOpeningStep: OpeningStep = {
  phase: PackOpeningPhase.CHOOSING.value,
  hasScene: false,
  current: 0,
  revealed: 0,
};
