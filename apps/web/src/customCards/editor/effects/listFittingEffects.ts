import type { CardEffect } from "@aegis/shared/effects/ir/card";
import { fitEffectToSection } from "@/customCards/editor/effects/fitEffectToSection";

type Params = Omit<Parameters<typeof fitEffectToSection>[0], "effect"> & { effects: readonly CardEffect[] };

export function listFittingEffects({ effects, ...target }: Params): Map<number, CardEffect> {
  const fittingEffects = new Map<string, [number, CardEffect]>();
  for (const [index, effect] of effects.entries()) {
    const fittingEffect = fitEffectToSection({ effect, ...target });
    const { isInherited: _, isLinked: __, ...behavior } = effect;
    const key = JSON.stringify(behavior);
    if (fittingEffect && !fittingEffects.has(key)) {
      fittingEffects.set(key, [index, fittingEffect]);
    }
  }
  return new Map(fittingEffects.values());
}
