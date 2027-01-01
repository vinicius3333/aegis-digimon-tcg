import type { CardDefinition } from "@aegis/shared/cards/types";
import { printedClauseForEffect } from "@aegis/shared/effects/printedClauses";
import type { CardEffect } from "@aegis/shared/effects/ir/card";

type Params = { card: CardDefinition; effects: readonly CardEffect[]; effectIndexes: readonly number[] };
type EffectGroup = { sentence?: string; effectIndexes: number[] };

export function groupEffectsBySentence({ card, effects, effectIndexes }: Params): EffectGroup[] {
  const groups = new Map<string | number, EffectGroup>();
  for (const index of effectIndexes) {
    const effect = effects[index];
    const sharesTrigger = effectIndexes.some((other) => other !== index && effects[other]?.trigger === effect?.trigger);
    const sentence =
      effect && printedClauseForEffect({ definition: card, effect, requireHints: sharesTrigger })?.trim();
    const key = sentence ? `${effect?.isInherited}-${effect?.isLinked}-${sentence}` : index;
    groups.set(key, { sentence, effectIndexes: [...(groups.get(key)?.effectIndexes ?? []), index] });
  }
  return [...groups.values()];
}
