import { readPrintedTiming } from "@aegis/shared/customCards/readPrintedTiming";
import type { SimilarOfficialClause } from "@aegis/shared/customCards/CustomScriptSuggestionContracts";
import type { CustomTextSection } from "@aegis/shared/customCards/CustomTextSection";
import { findClauseScript } from "#api/customCards/suggestion/findClauseScript";
import { formatPieceScript } from "#api/customCards/suggestion/formatPieceScript";
import { listClauseWords } from "#api/customCards/suggestion/listClauseWords";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
import { suggestionLimits } from "#api/customCards/suggestion/suggestionLimits";

type Params = { index: SuggestionIndex; section?: CustomTextSection; text: string; labels: readonly string[] };

export function findSimilarClauses({ index, section, text, labels }: Params): SimilarOfficialClause[] {
  const words = listClauseWords(text);
  const timing = labels.join();
  const preserveTiming = section !== undefined && readPrintedTiming(text) !== undefined;
  const sharedWordCounts = new Map<number, number>();
  for (const word of words) {
    for (const wording of index.wordingsByWord.get(word) ?? []) {
      sharedWordCounts.set(wording, (sharedWordCounts.get(wording) ?? 0) + 1);
    }
  }
  return [...sharedWordCounts]
    .flatMap(([position, shared]) => {
      const wording = index.wordings[position];
      const score = wording === undefined ? 0 : shared / (words.size + wording.wordCount - shared);
      return wording !== undefined &&
        (!preserveTiming || wording.labels === timing) &&
        score >= suggestionLimits.similarityMin
        ? [{ wording, score, timingRank: Number(wording.labels === timing) }]
        : [];
    })
    .sort((first, second) => second.score - first.score || second.timingRank - first.timingRank)
    .slice(0, suggestionLimits.similarClausesMax)
    .map(({ wording }) => {
      const script = section && formatPieceScript(findClauseScript({ index, section, text: wording.text })?.piece);
      return {
        text: wording.text,
        cardIds: wording.cardIds.slice(0, suggestionLimits.cardIdsMax),
        ...(script !== undefined && { script }),
      };
    });
}
