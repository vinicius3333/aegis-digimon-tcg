import type { CareerMissionProgress } from "@aegis/shared/career/CareerContracts";
import { getCareerDailyMissions } from "@aegis/shared/career/getCareerDailyMissions";
import { CareerMissionRow } from "@/career/shell/CareerMissionRow";

type Props = { missions: readonly CareerMissionProgress[] };

export function CareerGuideMissions({ missions }: Props) {
  const rows = missions.length
    ? missions
    : getCareerDailyMissions({ now: Date.now() }).map(({ value }) => ({ mission: value, progress: 0, paid: false }));
  return (
    <div className="career-window career-missions career-guide__missions">
      <ul>
        {rows.map((entry) => (
          <CareerMissionRow key={entry.mission} entry={entry} />
        ))}
      </ul>
    </div>
  );
}
