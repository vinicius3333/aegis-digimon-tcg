import { careerBattlePrefix } from "#shared/career/careerBattlePrefix";
import type { Perk } from "#shared/roguelike/Perk";

type Params = { foeId: string; anomaly?: Perk };

export function createCareerBattleId({ foeId, anomaly }: Params): string {
  return [`${careerBattlePrefix}${foeId}`, ...(anomaly ? [anomaly] : [])].join(":");
}
