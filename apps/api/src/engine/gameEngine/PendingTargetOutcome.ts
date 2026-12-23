import type { EffectTargetOutcome } from "@aegis/shared/protocol/EffectTargetOutcome";

export interface PendingTargetOutcome {
  sourceCardId?: string;
  outcome: EffectTargetOutcome;
}
