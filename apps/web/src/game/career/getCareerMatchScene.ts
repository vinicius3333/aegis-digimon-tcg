import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import type { CareerMatch } from "@/career/CareerMatch";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";
import { careerFriendsScene } from "@/career/friends/careerFriendsScene";
import { getCareerRegionScene } from "@/career/getCareerRegionScene";

type Params = { match: CareerMatch };

export function getCareerMatchScene({ match }: Params): string {
  if (match.isRoguelike) {
    return getCityStillPath({ name: "arena" });
  }
  const fight = findCareerFoe(match.foeId);
  return fight ? getCareerRegionScene({ region: fight.region }) : careerFriendsScene;
}
