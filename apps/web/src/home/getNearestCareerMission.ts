import type { CareerMissionProgress } from "@aegis/shared/career/CareerContracts";
import { CareerMission } from "@aegis/shared/career/CareerMission";

type Params = { missions: readonly CareerMissionProgress[] };

type Result = { mission: (typeof CareerMission)[keyof typeof CareerMission]; progress: number };

export function getNearestCareerMission({ missions }: Params): Result | undefined {
  return Object.values(CareerMission)
    .map((mission) => ({
      mission,
      progress: missions.find((entry) => entry.mission === mission.value)?.progress ?? mission.target,
    }))
    .filter(({ mission, progress }) => progress < mission.target)
    .sort(
      (left, right) =>
        right.progress / right.mission.target - left.progress / left.mission.target ||
        left.mission.target - right.mission.target,
    )[0];
}
