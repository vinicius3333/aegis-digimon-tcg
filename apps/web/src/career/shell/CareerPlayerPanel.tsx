import { CareerAvatar } from "@/career/CareerAvatar";
import { CareerProgressBar } from "@/career/CareerProgressBar";
import { getCareerProgress } from "@/career/getCareerProgress";
import type { PlayerIdentity } from "@/design/primitives";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { player: PlayerIdentity; victories: readonly string[] };

export function CareerPlayerPanel({ player, victories }: Props) {
  const { t } = useTranslation();
  const { won, total, areaName } = getCareerProgress({ victories });
  const area = areaName ?? t("career.tab.journey");
  const progress = `${area} · ${t("career.region.progress", { won, total })}`;
  return (
    <div className="career-window career-player">
      <CareerAvatar {...player} size={52} />
      <div className="career-player__details">
        <strong title={player.name}>{player.name}</strong>
        <div className="career-player__journey" title={progress}>
          <span aria-hidden="true">{area}</span>
          <b aria-hidden="true">
            {won}/{total}
          </b>
          <CareerProgressBar value={won} maximum={total} label={progress} />
        </div>
      </div>
    </div>
  );
}
