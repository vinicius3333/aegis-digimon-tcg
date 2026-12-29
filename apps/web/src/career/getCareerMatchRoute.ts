import type { CareerMatch } from "@/career/CareerMatch";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";

type Params = { match: CareerMatch; matchLogId?: string };

export function getCareerMatchRoute({ match, matchLogId }: Params): CareerRoute {
  if (!match.foeId) {
    return { section: CareerSection.LEAGUE.value };
  }
  return matchLogId
    ? { section: CareerSection.RESULT.value, id: matchLogId }
    : { section: CareerSection.FIGHT.value, id: match.foeId };
}
