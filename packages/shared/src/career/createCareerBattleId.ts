import { careerBattlePrefix } from "#shared/career/careerBattlePrefix";

type Params = { foeId: string };

export function createCareerBattleId({ foeId }: Params): string {
  return `${careerBattlePrefix}${foeId}`;
}
