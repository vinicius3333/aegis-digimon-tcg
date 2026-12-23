import type { LeaveCause } from "#shared/protocol/LeaveCause";

export interface EffectProtection {
  permanents: { permanentId: string; cardId: string }[];
  leaveCause?: LeaveCause;
}
