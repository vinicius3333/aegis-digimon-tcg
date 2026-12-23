import { getEffectOrigin } from "#api/engine/effects/getEffectOrigin";
import type { EffectContext } from "#api/engine/effects/context/effectContext";
import { effectProvenanceKinds } from "#api/engine/effects/effectProvenance";

export async function runInSourceEffectSeat<T>(ctx: EffectContext, body: () => T | Promise<T>): Promise<T> {
  ctx.fx.enterEffectResolution?.(
    ctx.source.ownerSeat,
    effectProvenanceKinds(ctx),
    ctx.source.permanent()?.permanentId,
    getEffectOrigin(ctx),
  );
  try {
    return await body();
  } finally {
    ctx.fx.leaveEffectResolution?.();
  }
}
