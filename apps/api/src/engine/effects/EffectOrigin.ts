import type { LeaveCause } from "@aegis/shared/protocol/LeaveCause";

export type EffectOrigin = Pick<LeaveCause, "sourceCardId" | "timing">;
