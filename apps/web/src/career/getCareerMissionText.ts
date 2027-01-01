import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import type { CareerMission } from "@aegis/shared/career/CareerMission";
import { careerMissionKeys } from "@/career/careerMissionKeys";
import type { Translate } from "@/i18n/translationTypes";

type Params = { mission: CareerMission; t: Translate };

export function getCareerMissionText({ mission, t }: Params): string {
  return t(careerMissionKeys[mission], {
    turn: careerEconomy.missionTurns,
    security: careerEconomy.missionSecurity,
  });
}
