import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";

export function joinFoldedClauses(clauses: readonly (FoldedClause | undefined)[]): FoldedClause {
  const known = clauses.filter((clause) => clause !== undefined);
  return {
    text: known.map(({ text }) => text).join(""),
    values: known.flatMap(({ values }) => values),
    filters: known.flatMap(({ filters }) => filters),
  };
}
