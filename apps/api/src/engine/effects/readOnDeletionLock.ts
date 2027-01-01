import type { Permanent } from "@aegis/shared";
import type { ContinuousEffectLedger } from "#api/engine/effects/continuous";
import { isTimingActivationDisabled } from "#api/engine/effects/timingActivation";

type Params = {
  continuous: Pick<ContinuousEffectLedger, "hasRestriction" | "isTimingEffectDisabled">;
  permanent: Permanent;
};

export function readOnDeletionLock({ continuous, permanent }: Params): { onDeletionLockedInstanceIds?: string[] } {
  if (!isTimingActivationDisabled(continuous, permanent.permanentId, "onDeletion")) {
    return {};
  }
  const cards = [permanent.topCard, ...permanent.stack, ...permanent.linked];
  return { onDeletionLockedInstanceIds: cards.flatMap((card) => (card ? [card.instanceId] : [])) };
}
