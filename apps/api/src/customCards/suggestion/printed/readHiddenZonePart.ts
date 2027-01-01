import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { readBudgetedCards } from "#api/customCards/suggestion/printed/readBudgetedCards";
import { readConsumedReduction } from "#api/customCards/suggestion/printed/readConsumedReduction";
import { readDeclinedReveal } from "#api/customCards/suggestion/printed/readDeclinedReveal";
import { readJointSacrifice } from "#api/customCards/suggestion/printed/readJointSacrifice";
import { readReturnedColorPlay } from "#api/customCards/suggestion/printed/readReturnedColorPlay";
import { readRevealedPlacement } from "#api/customCards/suggestion/printed/readRevealedPlacement";
import { readStackBattle } from "#api/customCards/suggestion/printed/readStackBattle";
import { readTamerDigivolution } from "#api/customCards/suggestion/printed/readTamerDigivolution";
import { readTriggeredReveal } from "#api/customCards/suggestion/printed/readTriggeredReveal";

export function readHiddenZonePart({ clause, subject }: PrintedPartParams): Action[] | undefined {
  const action =
    readBudgetedCards(clause) ?? readConsumedReduction(clause) ?? readReturnedColorPlay({ clause, subject });
  return action
    ? [action]
    : (readDeclinedReveal(clause) ??
        readTriggeredReveal({ clause, subject }) ??
        readRevealedPlacement({ clause, subject }) ??
        readJointSacrifice(clause) ??
        readStackBattle(clause) ??
        readTamerDigivolution(clause));
}
