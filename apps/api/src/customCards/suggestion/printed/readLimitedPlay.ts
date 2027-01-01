import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { joinFoldedClauses } from "#api/customCards/suggestion/printed/joinFoldedClauses";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readPrintedPlay } from "#api/customCards/suggestion/printed/readPrintedPlay";

type Params = { clause: FoldedClause; subject?: Target; isAttacker?: boolean };
type LimitParams = { action: Action; limit: string; isAboutAttacker: boolean };

const limits = [
  "of the same level",
  "without the same name as the cards in your battle area(?: or trash)?",
  "with as (?:high or lower|low or lower) an? use cost as that digimon's level",
  "with a use cost (?:less|lower) than or equal to that digimon's level",
].join("|");
const limited = new RegExp(`^(?<lead>.*\\{cards\\}) (?<limit>${limits})(?<rest> from .+)$`);

export function readLimitedPlay({ clause, subject, isAttacker }: Params): Action | undefined {
  const { lead, limit, rest } = matchFoldedClause({ clause, pattern: limited }) ?? {};
  if (!lead || !limit || !rest) {
    return undefined;
  }
  const action = readPrintedPlay({ clause: joinFoldedClauses([lead, rest]), subject });
  const isAboutAttacker = isAttacker === true && subject?.sourceRef === "triggerSubject";
  return action && addLimit({ action, limit: limit.text, isAboutAttacker });
}

function addLimit({ action, limit, isAboutAttacker }: LimitParams): Action | undefined {
  if (action.kind === "UseOptionWithoutCost") {
    return isAboutAttacker && limit.includes("use cost")
      ? { ...action, filter: { ...action.filter, playCostLteAttackerLevel: true } }
      : undefined;
  }
  if (action.kind !== "PlayWithoutCost" || limit.includes("use cost")) {
    return undefined;
  }
  if (limit.startsWith("without")) {
    return action.notSameNameAs
      ? undefined
      : { ...action, notSameNameAs: limit.endsWith("trash") ? ["battleArea", "trash"] : ["battleArea"] };
  }
  return isAboutAttacker
    ? {
        ...action,
        target: { ...action.target, filter: { ...action.target.filter, sameLevelAsAttacker: true } },
      }
    : undefined;
}
