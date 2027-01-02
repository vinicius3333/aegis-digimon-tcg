import { careerRivalIds } from "#shared/career/careerRivalIds";
import { listClosedCareerRegions } from "#shared/career/listClosedCareerRegions";
import { roguelikeRules } from "#shared/roguelike/roguelikeRules";

type Params = { victories: readonly string[]; arenaWins: number };

export function listCareerUnlocks({ victories, arenaWins }: Params): string[] {
  const openedCount = Math.floor(arenaWins / roguelikeRules.winsPerRegion);
  const opened = listClosedCareerRegions({ victories })
    .slice(0, openedCount)
    .flatMap(({ foes, requiresCompleteJourney }) =>
      requiresCompleteJourney ? careerRivalIds : foes.map(({ id }) => id),
    );
  return [...new Set([...victories, ...opened])];
}
