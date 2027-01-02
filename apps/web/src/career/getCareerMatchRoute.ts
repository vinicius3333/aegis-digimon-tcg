import type { CareerMatch } from "@/career/CareerMatch";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { dailyFightId } from "@/career/daily/dailyFightId";

type Params = { match: CareerMatch; matchLogId?: string; isDraw?: boolean };

export function getCareerMatchRoute({ match, matchLogId, isDraw }: Params): CareerRoute {
  const { foeId, dailyAnomaly, isRoguelike } = match;
  if (isRoguelike) {
    return { section: CareerSection.ROGUELIKE.value, id: isDraw ? undefined : matchLogId };
  }
  if (foeId) {
    return matchLogId && !isDraw
      ? { section: CareerSection.RESULT.value, id: matchLogId }
      : { section: CareerSection.FIGHT.value, id: dailyAnomaly ? dailyFightId : foeId };
  }
  return matchLogId
    ? { section: CareerSection.RESULT.value, id: matchLogId }
    : { section: CareerSection.FRIENDS.value };
}
