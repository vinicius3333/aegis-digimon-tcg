import { CareerGoalKind } from "@aegis/shared/career/CareerGoalKind";
import { isCareerGoalMet } from "@aegis/shared/career/isCareerGoalMet";
import { CareerGoalState } from "@/game/career/CareerGoalState";

const TURNS_AT_RISK = 2;

type Params = Parameters<typeof isCareerGoalMet>[0];

export function getCareerGoalState(params: Params): CareerGoalState {
  if (!isCareerGoalMet(params)) {
    return CareerGoalState.LOST.value;
  }
  const { goal, turnCount, securityCount } = params;
  const amount = goal.amount ?? 0;
  const turnsAreShort = goal.kind === CareerGoalKind.WIN_BY_TURN.value && amount - turnCount <= TURNS_AT_RISK;
  const securityIsShort = goal.kind === CareerGoalKind.KEEP_SECURITY.value && securityCount === amount;
  return turnsAreShort || securityIsShort ? CareerGoalState.AT_RISK.value : CareerGoalState.ON_TRACK.value;
}
