import type { EffectTargetOutcome } from "@aegis/shared/protocol/EffectTargetOutcome";
import { EffectTargetOutcomeKind } from "@aegis/shared/protocol/EffectTargetOutcomeKind";
import { formatResolvedKeyword } from "@/game/keywordDisplay";
import { getLogCardName } from "@/game/log/getLogCardName";
import { getRestrictionLabelKey } from "@/game/log/getRestrictionLabelKey";
import type { Translate } from "@/i18n/translationTypes";

type Params = { outcome: EffectTargetOutcome; t: Translate };

export function describeTargetOutcome({ outcome, t }: Params): string {
  const card = getLogCardName(outcome);
  if (outcome.kind === EffectTargetOutcomeKind.PROTECTED.value) {
    return t("log.targetProtected", { card });
  }
  if (outcome.kind === EffectTargetOutcomeKind.KEYWORD.value) {
    return t("log.keywordGained", { card, keyword: formatResolvedKeyword(outcome.keyword, outcome.amount) });
  }
  const labelKey = getRestrictionLabelKey(outcome);
  return labelKey === undefined
    ? t("log.effectApplied", { card })
    : t("log.restrictionApplied", { card, restriction: t(labelKey) });
}
