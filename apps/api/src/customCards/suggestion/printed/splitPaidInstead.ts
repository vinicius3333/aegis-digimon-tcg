import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";

type PaidReplacement = { before?: ClauseTemplate; usual: ClauseTemplate; paid: ClauseTemplate };

const replacement =
  /^(?:(?<before>(?!(?:by|if|when|while)\b)[^.・"]+)\.then,? ?)?(?<usual>(?!(?:by|if|when|while)\b)[^.・"]+)\.(?<cost>by [^.,・"]+),(?<early>instead,? )?(?<replaced>[^.・"]+?)(?<late>(?: |(?<=>))instead)?\.?$/d;

export function splitPaidInstead(clause: ClauseTemplate): PaidReplacement | undefined {
  const { before, usual, cost, early, replaced, late } = replacement.exec(clause.template)?.indices?.groups ?? {};
  if (!usual || !cost || !replaced || Boolean(early) === Boolean(late)) {
    return undefined;
  }
  const slice = ([start, end]: [number, number]) => sliceClauseTemplate({ clause, start, end });
  const [lead, rest] = [slice(cost), slice(replaced)];
  return {
    ...(before && { before: slice(before) }),
    usual: slice(usual),
    paid: { template: `${lead.template},${rest.template}`, values: [...lead.values, ...rest.values] },
  };
}
