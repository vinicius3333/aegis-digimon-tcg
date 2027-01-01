import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

type Params = { clause: FoldedClause; read: (clause: FoldedClause) => Action | undefined };

export function readChosenAction({ clause, read }: Params): Action | undefined {
  const chosen = matchFoldedClause({ clause, pattern: /^you may (?<move>.+)$/ })?.move;
  const action = read(chosen ?? clause);
  return action && chosen ? ({ ...withoutMinimum(action), optional: true } as Action) : action;
}

function withoutMinimum(action: Action): Action {
  if (!("target" in action) || action.target?.minimum === undefined) {
    return action;
  }
  const { minimum: _, ...target } = action.target;
  return { ...action, target } as Action;
}
