import type { EffectContext } from "#api/engine/effects/EffectContext";

interface Params {
  ctx: EffectContext;
  maximum: number;
  minimum?: number;
  optional?: boolean;
}

export async function chooseDeckTrashAmount({ ctx, maximum, minimum, optional }: Params): Promise<number> {
  const fewest = Math.min(minimum ?? (optional === true ? 1 : 0), maximum);
  if (fewest === maximum) {
    return maximum;
  }
  const labels = Array.from({ length: maximum - fewest + 1 }, (_, index) => {
    const amount = fewest + index;
    return `Trash ${amount} card${amount === 1 ? "" : "s"}`;
  });
  return fewest + (await ctx.ask.chooseOption(ctx, labels));
}
