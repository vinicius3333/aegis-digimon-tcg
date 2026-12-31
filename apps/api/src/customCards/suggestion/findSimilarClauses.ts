import { readPrintedTiming } from "@aegis/shared/customCards/readPrintedTiming";
import type { SimilarOfficialClause } from "@aegis/shared/customCards/CustomScriptSuggestionContracts";
import type { CustomTextSection } from "@aegis/shared/customCards/CustomTextSection";
import { formatCustomScript } from "@aegis/shared/customCards/script/formatCustomScript";
import { validateCustomScript } from "@aegis/shared/customCards/script/validateCustomScript";
import { findClauseScript } from "#api/customCards/suggestion/findClauseScript";
import { scoreWordings } from "#api/customCards/suggestion/scoreWordings";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
import { suggestionLimits } from "#api/customCards/suggestion/suggestionLimits";

type Params = { index: SuggestionIndex; section?: CustomTextSection; text: string; labels: readonly string[] };
type WordingParams = { index: SuggestionIndex; section: CustomTextSection; text: string };

export function findSimilarClauses({ index, section, text, labels }: Params): SimilarOfficialClause[] {
  const timing = labels.join();
  const preserveTiming = section !== undefined && readPrintedTiming(text) !== undefined;
  return scoreWordings({ index, text })
    .flatMap(({ wording, score }) =>
      (!preserveTiming || wording.labels === timing) && score >= suggestionLimits.similarityMin
        ? [{ wording, score, timingRank: Number(wording.labels === timing) }]
        : [],
    )
    .sort((first, second) => second.score - first.score || second.timingRank - first.timingRank)
    .slice(0, suggestionLimits.similarClausesMax)
    .map(({ wording }) => {
      const script = section && getWordingScript({ index, section, text: wording.text });
      return {
        text: wording.text,
        cardIds: wording.cardIds.slice(0, suggestionLimits.cardIdsMax),
        ...(script !== undefined && { script }),
      };
    });
}

function getWordingScript(params: WordingParams): string | undefined {
  const piece = findClauseScript(params)?.piece;
  if (piece === undefined || piece.effects.length === 0) {
    return undefined;
  }
  const validation = validateCustomScript(piece);
  return validation.isValid ? formatCustomScript(validation.script) : undefined;
}
