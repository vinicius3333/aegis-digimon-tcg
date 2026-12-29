import { CareerMission } from "@aegis/shared/career/CareerMission";
import type { TranslationKey } from "@/i18n/translationTypes";

export const careerMissionKeys: Record<CareerMission, TranslationKey> = {
  [CareerMission.FIRST_WIN.value]: "career.mission.firstWin",
  [CareerMission.THREE_WINS.value]: "career.mission.threeWins",
  [CareerMission.GOAL.value]: "career.mission.goal",
};
