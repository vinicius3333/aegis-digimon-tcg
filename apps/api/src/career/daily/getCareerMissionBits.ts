import { CareerService } from "@aegis/shared/career/CareerService";
import { getCareerDailyMissions } from "@aegis/shared/career/getCareerDailyMissions";
import { isCareerServiceOpen } from "@aegis/shared/career/isCareerServiceOpen";
import type { CareerVictoryRecord } from "#api/career/careerRecords";
import type { CareerDayBattle } from "#api/career/daily/CareerDayBattle";
import { getCareerMissionProgress } from "#api/career/daily/getCareerMissionProgress";

type Params = {
  victories: readonly CareerVictoryRecord[];
  battles: readonly CareerDayBattle[];
  battle: CareerDayBattle;
  now: number;
};

export function getCareerMissionBits({ victories, battles, battle, now }: Params): number {
  const defeated = victories.map(({ foeId }) => foeId);
  if (!isCareerServiceOpen({ service: CareerService.MISSIONS.value, victories: defeated })) {
    return 0;
  }
  const before = getCareerMissionProgress({ battles, now });
  const after = getCareerMissionProgress({ battles: [...battles, battle], now });
  return getCareerDailyMissions({ now })
    .filter((_, index) => after[index]!.paid && !before[index]!.paid)
    .reduce((sum, { bits }) => sum + bits, 0);
}
