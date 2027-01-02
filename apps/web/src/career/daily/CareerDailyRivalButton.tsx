import type { CareerDailyRival } from "@aegis/shared/career/CareerContracts";
import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import { CareerCharm } from "@/career/portrait/CareerCharm";
import { HudIcon } from "@/career/shell/HudIcon";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/daily/daily.css";

type Props = { daily: CareerDailyRival; onClick: () => void };

export function CareerDailyRivalButton({ daily: { foeId, anomaly, isPaid }, onClick }: Props) {
  const { t } = useTranslation();
  const name = findCareerFoe(foeId)?.foe.name ?? "";
  const title = t("career.daily.title");
  const status = isPaid ? t("career.mission.done") : t("career.loot.packsOne");
  return (
    <button
      type="button"
      className="career-window career-mission-strip career-daily-button"
      aria-label={`${title}: ${name}. ${status}`}
      onClick={() => {
        playSound("nav");
        onClick();
      }}
    >
      <CareerCharm name={name} />
      <span>
        <small>{title}</small>
        {name}
      </span>
      <HudIcon name={isPaid ? "check" : `perk-${anomaly}`} size={28} />
    </button>
  );
}
