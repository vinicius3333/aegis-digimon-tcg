import { CardKind } from "@aegis/shared/schema/enums";
import type { EffectContext } from "#api/engine/effects/EffectContext";
import { createLenderCardSource } from "#api/engine/effects/interpreter/actions/createLenderCardSource";
import { runtimeCompiledCard } from "#api/engine/effects/interpreter/compiledCards";

export function findTopCardOptionContext(ctx: EffectContext): EffectContext | undefined {
  const host = ctx.source.permanent();
  if (!host) {
    return undefined;
  }
  const { instanceId, cardId } = host.topCard;
  const hasOptionSide = ctx.game.definitionOf({ cardId }).kinds.includes(CardKind.Option);
  const hasMain = runtimeCompiledCard(cardId)?.effects.some(
    ({ trigger, isSecurity }) => trigger === "Main" && !isSecurity,
  );
  if (!hasOptionSide || !hasMain) {
    return undefined;
  }
  return {
    ...ctx,
    printedEffectCardId: undefined,
    source: createLenderCardSource({
      game: ctx.game,
      payload: { instanceId, cardId, ownerSeat: ctx.source.ownerSeat, permanentId: host.permanentId },
    }),
  };
}
