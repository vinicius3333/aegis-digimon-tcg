import type { Filter, Target } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { getPrintedOwner } from "#api/customCards/suggestion/printed/getPrintedOwner";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

type Params = { clause: FoldedClause | undefined; subject?: Target };

const counted =
  /^(?:(?<upTo>up to )?#|(?<all>all))?(?: of)? ?(?<owner>your opponent's |their |your )?(?<other>other )?\{cards\}(?<either> (?:and\/)?or \{cards\})?$/;

export function readPrintedTarget({ clause, subject }: Params): Target | undefined {
  if (!clause) {
    return undefined;
  }
  if (/^this (?:digimon|tamer)$/.test(clause.text)) {
    return selfTarget;
  }
  if (/^(?:it|that digimon|that tamer)$/.test(clause.text)) {
    const isKnown = subject?.count === 1 || subject?.filter.boundRef !== undefined;
    return isKnown && !(subject.isSelf && clause.text !== "it") ? subject : undefined;
  }
  if (/^(?:they|those digimon)$/.test(clause.text) && subject?.count !== 1) {
    return subject;
  }
  if (/^(?:they|(?:# of )?those digimon|# of the played \{cards\})$/.test(clause.text)) {
    const isTrigger = subject?.sourceRef === "triggerSubject" && (clause.values[0] ?? 1) === 1;
    return isTrigger &&
      clause.filters.every(({ kind, ...others }) => kind?.join() === "Digimon" && Object.keys(others).length === 0)
      ? subject
      : undefined;
  }
  const printed = counted.exec(clause.text)?.groups;
  const filter = printed?.either ? joinFieldFilters(clause.filters) : clause.filters[0];
  if (!printed || !filter || !isFieldFilter(filter)) {
    return undefined;
  }
  const { upTo, all, owner, other } = printed;
  const count = clause.text.startsWith("#") || upTo ? getPrintedCount(clause) : "all";
  if (count === undefined || (count === "all" && !owner && !all) || (other && owner !== "your ")) {
    return undefined;
  }
  return {
    filter: { ...filter, controller: getPrintedOwner(owner), ...(other && { excludeSelf: true }) },
    count,
    ...(upTo && { upTo: true }),
  };
}

function joinFieldFilters(filters: readonly Filter[]): Filter {
  return filters.every((filter) => Object.keys(filter).join() === "kind")
    ? { kind: filters.flatMap(({ kind }) => kind ?? []) }
    : { or: [...filters] };
}
