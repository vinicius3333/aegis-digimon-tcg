import type { PackOpeningPhase } from "@/packOpening/PackOpeningPhase";

export type OpeningStep = { phase: PackOpeningPhase; first: number; count: number; current: number; revealed: number };
