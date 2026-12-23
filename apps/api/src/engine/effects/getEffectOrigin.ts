import type { EffectContext } from "#api/engine/effects/context/effectContext";
import type { EffectOrigin } from "#api/engine/effects/EffectOrigin";

export function getEffectOrigin(ctx: Pick<EffectContext, "source" | "activeTiming">): EffectOrigin {
  return {
    sourceCardId: ctx.source.cardId,
    ...(ctx.activeTiming === undefined ? {} : { timing: ctx.activeTiming }),
  };
}
