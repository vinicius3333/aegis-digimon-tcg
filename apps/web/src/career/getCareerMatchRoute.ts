import type { CareerMatch } from "@/career/CareerMatch";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";

type Params = { match: CareerMatch; matchLogId?: string; isDraw?: boolean };

export function getCareerMatchRoute({ match, matchLogId, isDraw }: Params): CareerRoute {
  const { foeId, leagueGame, isFriendGame } = match;
  if (foeId) {
    return matchLogId && !isDraw
      ? { section: CareerSection.RESULT.value, id: matchLogId }
      : { section: CareerSection.FIGHT.value, id: foeId };
  }
  if (matchLogId && !leagueGame?.isPractice) {
    return { section: CareerSection.RESULT.value, id: matchLogId };
  }
  return { section: isFriendGame ? CareerSection.FRIENDS.value : CareerSection.LEAGUE.value };
}
