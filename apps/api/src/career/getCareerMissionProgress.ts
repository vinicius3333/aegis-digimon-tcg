import type { CareerMissionProgress } from "@aegis/shared/career/CareerContracts";
import { CareerMission } from "@aegis/shared/career/CareerMission";

type Params = { wins: number; goals: number };

export function getCareerMissionProgress({ wins, goals }: Params): CareerMissionProgress[] {
  return Object.values(CareerMission).map((mission) => {
    const amount = mission.value === CareerMission.GOAL.value ? goals : wins;
    return {
      mission: mission.value,
      progress: Math.min(mission.target, amount),
      paid: amount >= mission.target,
    };
  });
}
