import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";

export function getPrintedCount(clause: FoldedClause | undefined): number | undefined {
  const [count] = clause?.values ?? [];
  return typeof count === "number" && count > 0 ? count : undefined;
}
