import { careerBattlePrefix } from "#shared/career/careerBattlePrefix";
import { findCareerFoe } from "#shared/career/findCareerFoe";
import { findPerk } from "#shared/roguelike/findPerk";
import type { Perk } from "#shared/roguelike/Perk";
import { PerkKind } from "#shared/roguelike/PerkKind";

type Result = { foeId: string; anomaly?: Perk };

export function parseCareerBattleId(battleId: unknown): Result | undefined {
  if (typeof battleId !== "string" || !battleId.startsWith(careerBattlePrefix)) {
    return undefined;
  }
  const [id, rule, ...rest] = battleId.slice(careerBattlePrefix.length).split(":");
  const foeId = findCareerFoe(id)?.foe.id;
  if (!foeId || rest.length > 0) {
    return undefined;
  }
  if (rule === undefined) {
    return { foeId };
  }
  const perk = findPerk(rule);
  return perk?.kind === PerkKind.ANOMALY.value ? { foeId, anomaly: perk.value } : undefined;
}
