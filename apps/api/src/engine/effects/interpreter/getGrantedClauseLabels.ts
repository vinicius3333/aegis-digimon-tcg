import type { EffectContext } from "#api/engine/effects/EffectContext";
import { quotedGrantedClause, triggerLabel } from "#api/engine/effects/interpreter/describe";

type Params = { ctx: EffectContext; raw?: string; trigger: string };

export function getGrantedClauseLabels({ ctx, raw, trigger }: Params): {
  grantedEffectText?: string;
  printedClause: string;
} {
  const { effectText, inheritedEffectText, nameEn } = ctx.source.definition;
  const grantedEffectText =
    raw ??
    quotedGrantedClause(ctx.activeEffectText) ??
    quotedGrantedClause(effectText) ??
    quotedGrantedClause(inheritedEffectText);
  if (grantedEffectText === undefined) {
    return { printedClause: `[Granted] ${triggerLabel(trigger)}: ${nameEn}` };
  }
  return { grantedEffectText, printedClause: `[Granted] ${grantedEffectText}` };
}
