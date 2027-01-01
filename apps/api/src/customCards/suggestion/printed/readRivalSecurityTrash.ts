import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";

const rivalStack = "(?:your opponent's|their) security stack";
const chosenTrash = new RegExp(
  `^(?:(?:reveal|look at) all (?:of )?your opponent's security cards|(?:reveal|look at|search) your opponent's security stack)(?:,? ?and |,|\\.(?:then,)?)trash (?<count>#)(?: cards?)? (?:of|among) them(?:[.,](?:then,)?(?:place|return) the rest (?:in|into|to) ${rivalStack}(?: face[ -]down)?)?(?:[.,](?:then,)?|,? and )(?:your opponent shuffles|they shuffle|shuffle) ${rivalStack}$`,
);

export function readRivalSecurityTrash(clause: FoldedClause): Action[] | undefined {
  const amount = getPrintedCount(matchFoldedClause({ clause, pattern: chosenTrash })?.count);
  return amount === undefined
    ? undefined
    : [
        { kind: "SecurityManipulation", op: "trashTop", controller: "opponent", amount, source: "reveal" },
        { kind: "SecurityManipulation", op: "addBottom", controller: "opponent", source: "rest" },
        { kind: "SecurityManipulation", op: "shuffle", controller: "opponent" },
      ];
}
