import type { CareerMissionProgress } from "@aegis/shared/career/CareerContracts";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { CareerMission } from "@aegis/shared/career/CareerMission";
import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import { getCareerDailyMissions } from "@aegis/shared/career/getCareerDailyMissions";
import type { CareerDayBattle } from "#api/career/daily/CareerDayBattle";

type Params = { battles: readonly CareerDayBattle[]; now: number };

type AmountParams = { mission: CareerMission; battles: readonly CareerDayBattle[] };

function getLongestStreak(battles: readonly CareerDayBattle[]): number {
  let longest = 0;
  let current = 0;
  for (const { won } of battles) {
    current = won ? current + 1 : 0;
    longest = Math.max(longest, current);
  }
  return longest;
}

function getAmount({ mission, battles }: AmountParams): number {
  const wins = battles.filter(({ won }) => won);
  switch (mission) {
    case CareerMission.FIRST_WIN.value:
    case CareerMission.FIVE_WINS.value:
      return wins.length;
    case CareerMission.THREE_FIGHTS.value:
      return battles.filter(({ won, turnCount }) => won || turnCount >= careerEconomy.lossMinimumTurns).length;
    case CareerMission.TWO_RIVALS.value:
    case CareerMission.FOUR_RIVALS.value:
      return new Set(wins.map(({ rivalId }) => rivalId)).size;
    case CareerMission.GOAL.value:
    case CareerMission.THREE_GOALS.value:
      return wins.filter(({ goalMet }) => goalMet).length;
    case CareerMission.BOSS.value:
    case CareerMission.TWO_BOSSES.value:
      return wins.filter(({ rivalId }) => findCareerFoe(rivalId)?.foe.boss).length;
    case CareerMission.QUICK_WIN.value:
      return wins.filter(({ turnCount }) => turnCount > 0 && turnCount <= careerEconomy.missionTurns).length;
    case CareerMission.SAFE_WIN.value:
      return wins.filter(({ securityCount }) => securityCount >= careerEconomy.missionSecurity).length;
    case CareerMission.WIN_STREAK.value:
      return getLongestStreak(battles);
  }
}

export function getCareerMissionProgress({ battles, now }: Params): CareerMissionProgress[] {
  return getCareerDailyMissions({ now }).map(({ value: mission, target }) => {
    const amount = getAmount({ mission, battles });
    return { mission, progress: Math.min(target, amount), paid: amount >= target };
  });
}
