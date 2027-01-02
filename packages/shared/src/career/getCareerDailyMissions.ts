import { careerMissionDays } from "#shared/career/careerMissionDays";
import { getCareerDay } from "#shared/career/getCareerDay";

type Params = { now: number };

export function getCareerDailyMissions({ now }: Params): (typeof careerMissionDays)[number] {
  return careerMissionDays[getCareerDay({ now }).index % careerMissionDays.length]!;
}
