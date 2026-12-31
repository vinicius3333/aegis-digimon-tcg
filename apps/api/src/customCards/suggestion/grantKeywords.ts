import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { EffectDurationRef } from "@aegis/shared/effects/ir/durations";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { Keyword } from "@aegis/shared/effects/ir/keywords";
import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";

type Params = { keywords: string; target: Target; duration: EffectDurationRef; condition?: Condition };

const abilities: readonly Keyword[] = [
  "Blocker",
  "Guard",
  "Piercing",
  "Reboot",
  "Jamming",
  "Rush",
  "Raid",
  "Retaliation",
  "Alliance",
  "Evade",
  "Collision",
  "Barrier",
];

export function grantKeywords({ keywords, target, duration, condition }: Params): Action[] | undefined {
  const actions: Action[] = [];
  for (const [, name] of keywords.matchAll(/<([^<>]+)>/g)) {
    const keyword = abilities.find((ability) => ability.toLowerCase() === name);
    if (!keyword) {
      return undefined;
    }
    actions.push({ kind: "GainKeyword", keyword: { keyword }, target, duration, ...(condition && { condition }) });
  }
  return actions;
}
