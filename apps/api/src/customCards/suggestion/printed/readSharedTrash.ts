import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

const sharedTrash =
  /^(?:each player (?:trashes|discards)|(?:both|all) players (?:trash|discard)) (?<count>#) cards? (?:in|from) their hands?$/;

export function readSharedTrash(clause: FoldedClause): Action[] | undefined {
  const count = getPrintedCount(matchFoldedClause({ clause, pattern: sharedTrash })?.count);
  return count === undefined
    ? undefined
    : [
        { kind: "Trash", target: { filter: { controller: "mine", zone: "hand" }, count } },
        { kind: "Trash", target: { filter: { controller: "opponent", zone: "hand" }, count }, chooser: "opponent" },
      ];
}
