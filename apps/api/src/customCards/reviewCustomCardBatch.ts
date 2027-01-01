import { setImmediate } from "node:timers/promises";
import type { CustomCardFacts } from "@aegis/shared/customCards/CustomCardFacts";
import { CustomCardFactsProblemCode } from "@aegis/shared/customCards/CustomCardFactsProblemCode";
import type { CustomCardScriptProblem } from "@aegis/shared/customCards/CustomCardScriptProblem";
import type { CustomScriptSet } from "@aegis/shared/customCards/getCustomScriptRules";
import { CustomCardsFailure } from "#api/customCards/CustomCardsFailure";
import { reviewCustomCard } from "#api/customCards/reviewCustomCard";
import type { SubmittedCustomCard } from "#api/customCards/SubmittedCustomCard";

type Params = { cards: readonly SubmittedCustomCard[]; set: CustomScriptSet };
type ReviewedCard = { facts: CustomCardFacts; script: string | null; scriptProblems: CustomCardScriptProblem[] };
type ReviewParams = Parameters<typeof reviewCustomCard>[0] & { index: number };

function reviewCardAt({ index, ...card }: ReviewParams): ReturnType<typeof reviewCustomCard> {
  try {
    return reviewCustomCard(card);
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
}

export async function reviewCustomCardBatch({ cards, set }: Params): Promise<ReviewedCard[]> {
  const batch = cards.map(({ facts }, index) => ({ facts: reviewCardAt({ index, facts, script: null }).facts }));
  const scriptSet = { keywords: set.keywords, cards: [...set.cards, ...batch] };
  const reviewed: ReviewedCard[] = [];
  for (const [index, { facts }] of batch.entries()) {
    const { script } = cards[index]!;
    if (script === null) {
      reviewed.push({ facts, script, scriptProblems: [] });
      continue;
    }
    await setImmediate();
    const { scriptProblems } = reviewCardAt({ index, facts, script, set: scriptSet });
    reviewed.push({ facts, script, scriptProblems });
  }
  return reviewed;
}
