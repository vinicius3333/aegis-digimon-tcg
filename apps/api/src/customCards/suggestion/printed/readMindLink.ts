import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";

const linked = /^(?<choice>(?:you|this tamer) may )?<mind link> ?(?:(?:with|to) )?(?<target># of your \{cards\})$/;

export function readMindLink(clause: FoldedClause): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: linked });
  const target = readPrintedTarget({ clause: printed?.target });
  return target?.count === 1 && target.filter.kind?.join() === "Digimon"
    ? { kind: "MindLink", target, ...(printed?.choice && { optional: true }) }
    : undefined;
}
