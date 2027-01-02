import { getCardDefinition } from "@aegis/shared/cards/registry";
import type { CountMap } from "@/screens/deckCounts";
import { deckSectionLevel } from "@/screens/deckSectionLevel";

type Params = { main: CountMap };

export type DeckLevelCount = { level: number; count: number };

export function countDeckLevels({ main }: Params): DeckLevelCount[] {
  const counts = new Map([2, 3, 4, 5, 6, 7].map((level) => [level, 0]));
  for (const [cardId, count] of Object.entries(main)) {
    const definition = getCardDefinition(cardId);
    const level = definition ? deckSectionLevel(definition) : undefined;
    if (level !== undefined) {
      counts.set(level, (counts.get(level) ?? 0) + count);
    }
  }
  return [...counts].map(([level, count]) => ({ level, count })).sort((a, b) => a.level - b.level);
}
