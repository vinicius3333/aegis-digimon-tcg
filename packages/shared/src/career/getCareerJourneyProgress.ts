import { careerRivalIds } from "#shared/career/careerRivalIds";

type Params = { victories: readonly string[] };

export function getCareerJourneyProgress({ victories }: Params) {
  const won = careerRivalIds.filter((id) => victories.includes(id)).length;
  return { won, total: careerRivalIds.length, isComplete: won === careerRivalIds.length };
}
