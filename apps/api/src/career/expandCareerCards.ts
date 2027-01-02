type Entries = readonly (readonly [string, number])[];

export function expandCareerCards(entries: Entries): string[] {
  return entries.flatMap(([cardId, count]) => Array.from({ length: count }, () => cardId));
}
