import type { CustomCardFacts } from "@aegis/shared/customCards/CustomCardFacts";
import { CustomCardFactsProblemCode } from "@aegis/shared/customCards/CustomCardFactsProblemCode";
import { collectCustomScriptTexts } from "#api/customCards/collectCustomScriptTexts";
import { CustomCardsFailure } from "#api/customCards/CustomCardsFailure";
import { requireAllowedCustomText } from "#api/customCards/requireAllowedCustomText";
import { reviewCustomCard } from "#api/customCards/reviewCustomCard";
import type { SubmittedCustomCard } from "#api/customCards/SubmittedCustomCard";

type ReviewedCard = { facts: CustomCardFacts; script: string | null };

export function reviewCustomCardBatch(cards: readonly SubmittedCustomCard[]): ReviewedCard[] {
  return cards.map(({ facts, script }, index) => {
    try {
      const reviewed = reviewCustomCard({ facts, script: null });
      requireAllowedCustomText(script === null ? [] : collectCustomScriptTexts(script));
      return { facts: reviewed.facts, script };
    } catch (error) {
      if (!(error instanceof CustomCardsFailure)) {
        throw error;
      }
      const problems = error.problems ?? [{ path: [], code: CustomCardFactsProblemCode.INVALID_VALUE.value }];
      throw new CustomCardsFailure(
        error.code,
        problems.map(({ path, code }) => ({ path: ["cards", index, ...path], code })),
      );
    }
  });
}
