import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";

const trash =
  /^your opponent trashes cards (?:in|from) their hand equal to the number of cards added to (?:their )?hand by (?:the|that) effect$/;

export function readAddedHandTrash({ text }: FoldedClause): Action | undefined {
  return trash.test(text)
    ? { kind: "HandManipulation", op: "trashVariable", controller: "opponent", amount: "variable", chooser: "opponent" }
    : undefined;
}
