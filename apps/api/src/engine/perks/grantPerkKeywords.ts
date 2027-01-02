import type { Keyword } from "@aegis/shared/effects/ir/keywords";
import { EffectDuration } from "@aegis/shared/schema/enums";
import type { Permanent } from "@aegis/shared/schema/Permanent";
import type { PerkContext } from "#api/engine/perks/PerkContext";
import { listDigimon } from "#api/engine/perks/listDigimon";

type Params = PerkContext & { digimon?: readonly Permanent[]; keywords: readonly Keyword[]; checks?: number };

export function grantPerkKeywords({
  engine,
  seat,
  digimon = listDigimon({ engine, seat }),
  keywords,
  checks,
}: Params): void {
  const { primitives } = engine;
  for (const { permanentId } of digimon) {
    for (const keyword of keywords) {
      if (keyword === "Piercing") {
        primitives.grantPierce(permanentId, EffectDuration.UntilEachTurnEnd, { continuous: true });
        continue;
      }
      const amount = keyword === "SecurityAttack" ? checks : undefined;
      primitives.grantKeyword(permanentId, keyword, EffectDuration.UntilEachTurnEnd, amount, { continuous: true });
    }
  }
}
