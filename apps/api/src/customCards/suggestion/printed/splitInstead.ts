import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";

type Replacement = { usual: ClauseTemplate; condition: ClauseTemplate; replaced: ClauseTemplate };

const replacement =
  /^(?<usual>(?!(?:by|if|when|while)\b)[^.・"]+)\.(?<condition>if(?: |(?=\[))[^.,・"]+),(?<early>instead,? )?(?<replaced>[^.・"]+?)(?<late> instead)?\.?$/;

export function splitInstead(clause: ClauseTemplate): Replacement | undefined {
  const { usual, condition, early, replaced, late } = replacement.exec(clause.template)?.groups ?? {};
  if (!usual || !condition || !replaced || Boolean(early) === Boolean(late)) {
    return undefined;
  }
  const start = usual.length + 1;
  const next = start + condition.length + 1 + (early?.length ?? 0);
  return {
    usual: sliceClauseTemplate({ clause, start: 0, end: usual.length }),
    condition: sliceClauseTemplate({ clause, start, end: start + condition.length }),
    replaced: sliceClauseTemplate({ clause, start: next, end: next + replaced.length }),
  };
}
