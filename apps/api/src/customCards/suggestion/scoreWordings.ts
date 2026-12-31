import { listClauseWords } from "#api/customCards/suggestion/listClauseWords";
import type { IndexedWording, SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";

type Params = { index: Pick<SuggestionIndex, "wordings" | "wordingsByWord">; text: string };
type ScoredWording = { wording: IndexedWording; score: number };

export function scoreWordings({ index, text }: Params): ScoredWording[] {
  const words = listClauseWords(text);
  const sharedWordCounts = new Map<number, number>();
  for (const word of words) {
    for (const position of index.wordingsByWord.get(word) ?? []) {
      sharedWordCounts.set(position, (sharedWordCounts.get(position) ?? 0) + 1);
    }
  }
  return [...sharedWordCounts].flatMap(([position, shared]) => {
    const wording = index.wordings[position];
    return wording === undefined ? [] : [{ wording, score: shared / (words.size + wording.wordCount - shared) }];
  });
}
