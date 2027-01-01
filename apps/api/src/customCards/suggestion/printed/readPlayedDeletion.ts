import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

const deleted =
  /^at (?:(?<current>turn end|the end of (?:the|this) turn)|the end of your turn|(?<opponent>the (?:next )?end of your opponent's turn)),delete the just played \{cards\}$/;

export function readPlayedDeletion(clause: FoldedClause): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: deleted });
  if (printed?.opponent) {
    return { kind: "DelayedDelete", timing: "endOfOpponentTurn" };
  }
  return printed && { kind: "DelayedDeletePlayed", timing: printed.current ? "endOfCurrentTurn" : "endOfOwnerTurn" };
}
