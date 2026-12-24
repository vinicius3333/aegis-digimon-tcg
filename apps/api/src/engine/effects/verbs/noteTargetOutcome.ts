import type { EffectTargetResult } from "@aegis/shared/protocol/EffectTargetOutcome";
import { EffectTargetOutcomeKind } from "@aegis/shared/protocol/EffectTargetOutcomeKind";
import type { PrimitivesContext } from "./context.js";

type Params = {
  pc: PrimitivesContext;
  permanentId: string;
  result: EffectTargetResult;
};

export function noteTargetOutcome({ pc, permanentId, result }: Params): void {
  if (pc.continuousOpt() !== undefined || pc.effectSeatStack.length === 0) {
    return;
  }
  const cardId = pc.access.permanentById(permanentId)?.topCard?.cardId;
  if (cardId === undefined) {
    return;
  }
  const actualResult = pc.helpers.isRestricted(permanentId, "beAffected")
    ? { kind: EffectTargetOutcomeKind.PROTECTED.value }
    : result;
  pc.engine.noteTargetOutcome?.({
    sourceCardId: pc.effectOriginStack.at(-1)?.sourceCardId,
    outcome: { ...actualResult, permanentId, cardId },
  });
}
