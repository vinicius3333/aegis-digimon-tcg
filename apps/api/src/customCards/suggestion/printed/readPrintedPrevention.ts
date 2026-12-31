import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { ReplacementEvent } from "@aegis/shared/effects/ir/actions/replacement";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";

type Params = { clause: FoldedClause; event: ReplacementEvent | undefined };

const staying =
  /^(?:it|this digimon) doesn't leave(?: the battle area)?$|^prevent it(?: from leaving(?: play| the battle area)?)?$/;
const surviving = /^(?:it|this digimon) isn't deleted$|^prevent (?:it|(?:that|the|its) deletion)$/;

export function readPrintedPrevention({ clause: { text }, event }: Params): Action | undefined {
  const isPrevented =
    (event === "wouldLeavePlay" && staying.test(text)) || (event === "wouldBeDeleted" && surviving.test(text));
  return isPrevented ? { kind: "Prevent" } : undefined;
}
