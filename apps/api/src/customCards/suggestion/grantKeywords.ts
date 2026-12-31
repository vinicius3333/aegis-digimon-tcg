import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { EffectDurationRef } from "@aegis/shared/effects/ir/durations";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import { grantableKeywords } from "#api/customCards/suggestion/grantableKeywords";

type Params = { keywords: string; target: Target; duration: EffectDurationRef; condition?: Condition };

export function grantKeywords({ keywords, target, duration, condition }: Params): Action[] | undefined {
  const actions: Action[] = [];
  for (const [, name] of keywords.matchAll(/<([^<>]+)>/g)) {
    const keyword = grantableKeywords.find((grantable) => grantable.toLowerCase() === name);
    if (!keyword) {
      return undefined;
    }
    actions.push({ kind: "GainKeyword", keyword: { keyword }, target, duration, ...(condition && { condition }) });
  }
  return actions;
}
