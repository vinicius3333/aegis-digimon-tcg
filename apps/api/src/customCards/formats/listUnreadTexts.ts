import type { CustomCardFacts } from "@aegis/shared/customCards/CustomCardFacts";
import { CustomClauseMatch } from "@aegis/shared/customCards/CustomClauseMatch";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";
import { suggestScript } from "#api/customCards/suggestion/suggestScript";

const unreadMatches: ReadonlySet<string> = new Set(
  Object.values(CustomClauseMatch).flatMap(({ value, hasScript }) => (hasScript ? [] : value)),
);

export async function listUnreadTexts(cards: readonly Partial<CustomCardFacts>[]): Promise<string[]> {
  const index = await getSuggestionIndex();
  const tokenNames = cards.flatMap(({ isToken, name }) => (isToken && name ? name : []));
  const counts = new Map<string, number>();
  for (const request of cards) {
    const { clauses } = await suggestScript({ index, request, rules: { tokenNames } });
    for (const { match, section, text } of clauses) {
      if (unreadMatches.has(match)) {
        const line = `${section}\t${text.replace(/\s+/g, " ")}`;
        counts.set(line, (counts.get(line) ?? 0) + 1);
      }
    }
  }
  return [...counts].sort(([, first], [, second]) => second - first).map(([line, count]) => `${count}\t${line}`);
}
