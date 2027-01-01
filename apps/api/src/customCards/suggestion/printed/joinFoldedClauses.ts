import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";

export function joinFoldedClauses(clauses: readonly FoldedClause[]): FoldedClause {
  return {
    text: clauses.map(({ text }) => text).join(""),
    values: clauses.flatMap(({ values }) => values),
    filters: clauses.flatMap(({ filters }) => filters),
  };
}
