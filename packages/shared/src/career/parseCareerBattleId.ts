import { careerBattlePrefix } from "#shared/career/careerBattlePrefix";
import { findCareerFoe } from "#shared/career/findCareerFoe";

export function parseCareerBattleId(battleId: unknown): string | undefined {
  if (typeof battleId !== "string" || !battleId.startsWith(careerBattlePrefix)) {
    return undefined;
  }
  return findCareerFoe(battleId.slice(careerBattlePrefix.length))?.foe.id;
}
