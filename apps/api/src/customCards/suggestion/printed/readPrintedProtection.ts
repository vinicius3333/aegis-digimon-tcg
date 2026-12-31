import type { ReplacementAction } from "@aegis/shared/effects/ir/actions/replacement";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { printedLeaveCauses } from "#api/customCards/suggestion/printed/printedLeaveCauses";
import { readPrintedCost } from "#api/customCards/suggestion/printed/readPrintedCost";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

const all = "(?<all>they (?:don't leave|aren't deleted)|prevent (?:those|the) deletions?)";
const self = "(?:it|that digimon|this digimon) (?:doesn't leave|isn't deleted)|prevent (?:that|the) deletion";
const one = String.raw`prevent (?<one># )of those deletions|(?<single># )of (?:those|your) (?:digimon|\{cards\}) (?:doesn't leave|isn't deleted)`;
const protection = new RegExp(
  `^when (?:(?<self>this digimon)|(?:any of |(?<lone>one of ))?your (?<cards>\\{cards\\})) would (?<event>leave the battle area|be deleted)(?: (?<cause>${Object.keys(printedLeaveCauses).join("|")}))?,by (?<cost>.+?),(?:${all}|(?<own>${self})|${one})$`,
);

export function readPrintedProtection(clause: FoldedClause): ReplacementAction | undefined {
  const printed = matchFoldedClause({ clause, pattern: protection });
  const cost = printed?.cost && readPrintedCost(printed.cost);
  if (!printed || !cost) {
    return undefined;
  }
  const { self: isSelf, lone, cards, event, cause, all: isAll, own, one: some, single } = printed;
  const [filter] = cards?.filters ?? [];
  const saved = (some ?? single)?.values[0];
  const savesOne = own ? lone && !/this digimon/.test(own.text) : saved === 1;
  const isDeletion = event?.text === "be deleted";
  const savesFromDeletion = / deletions?$/.test(clause.text);
  if (
    (savesFromDeletion && !isDeletion) ||
    (isSelf ? !own : !filter || !isFieldFilter(filter) || (!isAll && !savesOne))
  ) {
    return undefined;
  }
  const guarded = { ...filter, controller: "mine" } as const;
  return {
    kind: "Replacement",
    event: isDeletion ? "wouldBeDeleted" : "wouldLeavePlay",
    mode: "prevent",
    optional: true,
    ...(cause && { leaveCause: printedLeaveCauses[cause.text] }),
    sourceFilter: isSelf ? { isSelfRef: true } : guarded,
    target: isSelf ? selfTarget : { filter: guarded, count: isAll ? "all" : 1 },
    ...(isAll && { affectsAll: true }),
    cost,
  };
}
