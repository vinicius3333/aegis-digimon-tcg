import type { PackOpeningPhase } from "@/packOpening/PackOpeningPhase";

export type OpeningStep = { phase: PackOpeningPhase; hasScene: boolean; current: number; revealed: number };
