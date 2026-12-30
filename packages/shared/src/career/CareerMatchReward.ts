import type { CareerMatchKind } from "#shared/career/CareerMatchKind";
import type { CareerMatchOutcome } from "#shared/career/CareerMatchOutcome";

export type CareerMatchReward = {
  matchId: string;
  kind: CareerMatchKind;
  outcome: CareerMatchOutcome;
  opponentName: string | null;
  bits: number;
  packs: Record<string, number>;
  ratingChange: number;
  isPaid: boolean;
};
