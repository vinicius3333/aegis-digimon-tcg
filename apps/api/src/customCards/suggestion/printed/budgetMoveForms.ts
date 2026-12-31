import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import type { PrintedForm } from "#api/customCards/suggestion/printed/readFirstMatch";

const rivals = String.raw`(?:your opponent's|their) (?<cards>\{cards\})`;
const attribute = "(?<attribute>dp|play costs?)";
const place = "to (?<place>hand|the bottom of the deck)";
const limits = [
  String.raw`whose (?:total |combined )?${attribute} adds? up to (?:(?<limit>#) or less|(?<own>(?:equal(?: to)? or )?less than(?: or equal to)? this digimon's dp))`,
  String.raw`so that their (?:total |combined )?${attribute}(?: total)? is (?:up to (?<limit>#)|(?<under>#) or less)`,
];

export const budgetMoveForms: readonly PrintedForm<Action>[] = limits.flatMap((limit): PrintedForm<Action>[] => [
  [
    new RegExp(`^choose any number of ${rivals} ${limit} and (?<verb>delete|return) them(?: ${place})?$`),
    (groups) => readBudgetMove(groups),
  ],
  [new RegExp(`^(?<verb>delete) any number of ${rivals} ${limit}$`), (groups) => readBudgetMove(groups)],
  [new RegExp(`^(?<verb>return) any number of ${rivals} ${limit} ${place}$`), (groups) => readBudgetMove(groups)],
]);

function readBudgetMove(groups: Record<string, FoldedClause | undefined>): Action | undefined {
  const { cards, attribute: measured, limit, under, own, verb, place: destination } = groups;
  const budget = getPrintedCount(limit ?? under);
  const [printed] = cards?.filters ?? [];
  const isPower = measured?.text === "dp";
  const isDeletion = verb?.text === "delete";
  if (
    !printed ||
    !isFieldFilter(printed) ||
    (budget === undefined && !(own && isPower)) ||
    isDeletion === (destination !== undefined)
  ) {
    return undefined;
  }
  const filter = { ...printed, controller: "opponent" as const };
  if (!isDeletion) {
    return isPower
      ? undefined
      : {
          kind: "Return",
          target: { filter, count: "all", totalPlayCostBudget: budget, minimum: 1 },
          to: destination?.text === "hand" ? "hand" : "deckBottom",
        };
  }
  if (isPower) {
    const cap = own ? { totalDpCapFromSourceDp: true } : { totalDpCap: budget };
    return { kind: "Delete", target: { filter, count: "all", ...cap } };
  }
  return budget === undefined ? undefined : { kind: "DeleteBudget", minimum: 1, filter, budget, upTo: true };
}
