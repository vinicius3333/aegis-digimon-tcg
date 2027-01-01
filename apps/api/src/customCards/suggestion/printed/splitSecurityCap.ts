import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";

type CappedClause = { base: ClauseTemplate; maxSecurity: number };

const cap =
  /[.>] ?\.?this effect can't increase the number of (?:cards in your security stack|your security cards) to # or more\.?$/;

export function splitSecurityCap(clause: ClauseTemplate): CappedClause | undefined {
  const start = cap.exec(clause.template)?.index;
  const limit = clause.values.at(-1);
  return start && typeof limit === "number" && limit > 1
    ? {
        base: sliceClauseTemplate({ clause, start: 0, end: clause.template[start] === ">" ? start + 1 : start }),
        maxSecurity: limit - 1,
      }
    : undefined;
}
