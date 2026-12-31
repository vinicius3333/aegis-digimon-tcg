import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";

type Fallback = { first: ClauseTemplate; rest: ClauseTemplate; condition: Condition };

const fallback =
  /\.?if (?:(?:this effect|this) (?:didn't|did not) (?<failed>delete|suspend)(?: (?:a|any|an opponent's) digimon)?|you do|this effect deleted(?: (?:a|any|an opponent's) digimon)?),/;
const failures: Readonly<Record<string, Condition["kind"]>> = {
  delete: "ifThisEffectDidNotDelete",
  suspend: "ifThisEffectDidNotSuspend",
};

export function splitFallback(clause: ClauseTemplate): Fallback | undefined {
  const link = fallback.exec(clause.template);
  return link && link.index > 0
    ? {
        first: sliceClauseTemplate({ clause, start: 0, end: link.index }),
        rest: sliceClauseTemplate({ clause, start: link.index + link[0].length }),
        condition: { kind: failures[link.groups?.failed ?? ""] ?? "ifThisEffectActed" },
      }
    : undefined;
}
