import type { CareerMatch } from "@/career/CareerMatch";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";

type Params = { match: CareerMatch; matchLogId?: string; isDraw?: boolean };

export function getCareerMatchRoute({ match, matchLogId, isDraw }: Params): CareerRoute {
  if (!match.foeId) {
    return { section: CareerSection.LEAGUE.value };
  }
  return matchLogId && !isDraw
    ? { section: CareerSection.RESULT.value, id: matchLogId }
    : { section: CareerSection.FIGHT.value, id: match.foeId };
}
