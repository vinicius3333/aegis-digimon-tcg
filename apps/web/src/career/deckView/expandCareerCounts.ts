export function expandCareerCounts(counts: readonly (readonly [string, number])[]): string[] {
  return counts.flatMap(([cardId, count]) => Array.from({ length: count }, () => cardId));
}
