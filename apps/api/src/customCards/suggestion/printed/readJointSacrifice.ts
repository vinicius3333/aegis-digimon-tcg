import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { ComparedCard } from "#api/customCards/suggestion/printed/ComparedCard";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";

const joint = /^you may delete (?<own># of your \{cards\}) and (?<rivals>all of (?:your opponent's|their) \{cards\})$/;

export function readJointSacrifice(clause: FoldedClause): Action[] | undefined {
  const printed = matchFoldedClause({ clause, pattern: joint });
  const own = readPrintedTarget({ clause: printed?.own });
  const rivals = readPrintedTarget({ clause: printed?.rivals });
  return own?.count === 1 && rivals
    ? [
        {
          kind: "SelectBind",
          target: { ...own, bindAs: ComparedCard.CHOSEN.value },
          optional: true,
          abortOnDecline: true,
        },
        {
          kind: "Delete",
          target: { filter: { boundRef: ComparedCard.CHOSEN.value }, count: 1 },
          additionalSimultaneousTargets: [rivals],
        },
      ]
    : undefined;
}
