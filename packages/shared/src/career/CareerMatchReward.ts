import type { CareerMatchKind } from "#shared/career/CareerMatchKind";
import type { CareerMatchOutcome } from "#shared/career/CareerMatchOutcome";

export type CareerMatchReward = {
  matchId: string;
  kind: CareerMatchKind;
  outcome: CareerMatchOutcome;
  opponentName: string | null;
  bits: number;
  missionBits?: number;
  data?: number;
  packs: Record<string, number>;
  isPaid: boolean;
  turnCount?: number;
  securityCount?: number;
};
