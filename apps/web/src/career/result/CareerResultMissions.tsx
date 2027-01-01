import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { getStageDelay } from "@/career/result/getStageDelay";
import { resultTimeline } from "@/career/result/resultTimeline";
import { CareerMissionTrack } from "@/career/shell/CareerMissionTrack";
import { HudIcon } from "@/career/shell/HudIcon";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { missions: CareerProfile["missions"]; bits: number };

export function CareerResultMissions({ missions, bits }: Props) {
  const { t, locale } = useTranslation();
  const done = missions.filter(({ paid }) => paid).length;
  return (
    <p
      className="career-result__missions"
      data-paid={bits > 0 || undefined}
      style={getStageDelay(resultTimeline.missions)}
    >
      <HudIcon name="missions" size={24} />
      <span>{t("career.mission.title")}</span>
      {bits > 0 ? <strong>{t("career.mission.paid", { bits: bits.toLocaleString(locale) })}</strong> : null}
      <CareerMissionTrack done={done} total={missions.length} />
      <span className="aegis-sr-only">{t("career.mission.progress", { progress: done, target: missions.length })}</span>
    </p>
  );
}
