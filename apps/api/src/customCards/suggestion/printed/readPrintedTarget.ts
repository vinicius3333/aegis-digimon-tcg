import type { Controller } from "@aegis/shared/effects/ir/filters/zones";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

type Params = { clause: FoldedClause | undefined; subject?: Target };

const counted = /^(?:(?<upTo>up to )?#|(?<all>all))?(?: of)? ?(?<owner>your opponent's |their |your )?\{cards\}$/;

export function readPrintedTarget({ clause, subject }: Params): Target | undefined {
  if (!clause) {
    return undefined;
  }
  if (/^this (?:digimon|tamer)$/.test(clause.text)) {
    return selfTarget;
  }
  if (/^(?:it|that digimon|that tamer)$/.test(clause.text)) {
    return subject;
  }
  const printed = counted.exec(clause.text)?.groups;
  const [filter] = clause.filters;
  if (!printed || !filter || !isFieldFilter(filter)) {
    return undefined;
  }
  const { upTo, all, owner } = printed;
  const count = clause.text.startsWith("#") || upTo ? getPrintedCount(clause) : "all";
  if (count === undefined || (count === "all" && !owner && !all)) {
    return undefined;
  }
  return {
    filter: { ...filter, controller: getController(owner?.trim()) },
    count,
    ...(upTo && { upTo: true }),
  };
}

function getController(owner: string | undefined): Controller {
  if (owner === undefined) {
    return "any";
  }
  return owner === "your" ? "mine" : "opponent";
}
