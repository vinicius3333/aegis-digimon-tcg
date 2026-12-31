import type { ReplacementAction } from "@aegis/shared/effects/ir/actions/replacement";
import { CardPlace } from "#api/customCards/suggestion/printed/CardPlace";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { printedLeaveCauses } from "#api/customCards/suggestion/printed/printedLeaveCauses";
import { readPrintedCost } from "#api/customCards/suggestion/printed/readPrintedCost";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";
import { spareLeavingCard } from "#api/customCards/suggestion/printed/spareLeavingCard";

const all = "(?<all>they (?:don't leave|aren't deleted)|prevent (?:those|the) deletions?)";
const self =
  "(?:it|that digimon|this digimon) (?:doesn't leave|isn't deleted)|prevent (?:that|the|its|that digimon's) deletion|prevent it(?: from leaving(?: play| the battle area)?)?";
const one = String.raw`prevent (?<one># )of (?:those deletions|(?:them|those digimon) from leaving(?: play| the battle area)?)|(?<single># )of (?:those|your) (?:digimon|\{cards\}) (?:doesn't leave|isn't deleted)`;
const protection = new RegExp(
  `^when (?:(?<self>this digimon)|(?:any of |(?<lone>one of |# of ))?your (?<cards>\\{cards\\})) would (?<event>leave the battle area|be deleted)(?: (?<cause>${Object.keys(printedLeaveCauses).join("|")}))?,by (?<cost>.+?),(?:${all}|(?<own>${self})|${one})$`,
);

const digivolved =
  /^when one of your (?<cards>\{cards\}) would be deleted,by digivolving it into this card without paying the cost,prevent that deletion$/;

export function readPrintedProtection({ clause, cardPlace }: PrintedPartParams): ReplacementAction | undefined {
  const [host] = matchFoldedClause({ clause, pattern: digivolved })?.cards?.filters ?? [];
  if (host && isFieldFilter(host) && cardPlace === CardPlace.TRASH.value) {
    return {
      kind: "Replacement",
      event: "wouldBeDeleted",
      sourceFilter: { zone: "trash", controller: "mine" },
      target: { filter: { ...host, controller: "mine" }, count: 1 },
      mode: "prevent",
      leaveCause: "any",
      digivolveFromTrash: true,
      optional: true,
    };
  }
  const printed = matchFoldedClause({ clause, pattern: protection });
  const cost = printed?.cost && readPrintedCost({ clause: printed.cost });
  if (!printed || !cost) {
    return undefined;
  }
  const { self: isSelf, lone, cards, event, cause, all: isAll, own, one, single } = printed;
  const [filter] = cards?.filters ?? [];
  const saved = (one ?? single)?.values[0];
  const isOne = lone
    ? lone.text === "one of " || lone.values[0] === 1
    : filter?.excludeSelf || /\b(?:its?|that digimon)\b/.test(own?.text ?? "");
  const savesOne = own ? isOne && !/this digimon/.test(own.text) : saved === 1;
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
    ...(cause && printedLeaveCauses[cause.text]),
    sourceFilter: isSelf ? { isSelfRef: true } : guarded,
    target: isSelf ? selfTarget : { filter: guarded, count: isAll ? "all" : 1 },
    ...(isAll && { affectsAll: true }),
    cost: isSelf ? cost : spareLeavingCard(cost),
  };
}
