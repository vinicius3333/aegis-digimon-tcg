import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { foldClause } from "#api/customCards/suggestion/printed/foldClause";
import { type EffectOutcome, readEffectOutcome } from "#api/customCards/suggestion/printed/readEffectOutcome";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";

export type Fallback = EffectOutcome & { first: ClauseTemplate; rest: ClauseTemplate };

const link = /[.;]? ?\bif (?<stated>[^,.:・"]{1,160}),/g;
const rivalChoice = /\byour opponent may [^.]*$/;
const declined = /^they (?:don't|do not|didn't|did not)(?: trash(?: a card)?)?$/;
const declinableKinds: readonly Action["kind"][] = ["PlayWithoutCost", "SecurityManipulation", "Trash"];

export function splitFallback(clause: ClauseTemplate & { linkStart?: number }): Fallback | undefined {
  const { template, linkStart = 0 } = clause;
  for (const { 0: text, index, groups } of template.matchAll(link)) {
    const stated = groups?.stated ?? "";
    const end = index + text.length;
    const outcome: EffectOutcome | undefined =
      declined.test(stated) && rivalChoice.test(template.slice(0, index))
        ? { condition: { kind: "ifThisEffectDidNotAct" }, kinds: declinableKinds }
        : readEffectOutcome(foldClause(sliceClauseTemplate({ clause, start: end - 1 - stated.length, end: end - 1 })));
    if (index > linkStart && outcome) {
      return {
        ...outcome,
        first: sliceClauseTemplate({ clause, start: 0, end: index }),
        rest: sliceClauseTemplate({ clause, start: end }),
      };
    }
  }
  return undefined;
}
