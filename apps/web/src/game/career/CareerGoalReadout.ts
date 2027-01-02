import type { CareerGoal } from "@aegis/shared/career/CareerRegion";

export type CareerGoalReadout = { goal: CareerGoal; mainDeck: readonly string[]; isMet?: boolean };
