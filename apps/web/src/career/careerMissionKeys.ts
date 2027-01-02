import { CareerMission } from "@aegis/shared/career/CareerMission";
import type { TranslationKey } from "@/i18n/translationTypes";

export const careerMissionKeys: Record<CareerMission, TranslationKey> = {
  [CareerMission.FIRST_WIN.value]: "career.mission.firstWin",
  [CareerMission.THREE_FIGHTS.value]: "career.mission.threeFights",
  [CareerMission.TWO_RIVALS.value]: "career.mission.twoRivals",
  [CareerMission.GOAL.value]: "career.mission.goal",
  [CareerMission.BOSS.value]: "career.mission.boss",
  [CareerMission.QUICK_WIN.value]: "career.mission.quickWin",
  [CareerMission.SAFE_WIN.value]: "career.mission.safeWin",
  [CareerMission.FIVE_WINS.value]: "career.mission.fiveWins",
  [CareerMission.WIN_STREAK.value]: "career.mission.winStreak",
  [CareerMission.FOUR_RIVALS.value]: "career.mission.fourRivals",
  [CareerMission.THREE_GOALS.value]: "career.mission.threeGoals",
  [CareerMission.TWO_BOSSES.value]: "career.mission.twoBosses",
};
