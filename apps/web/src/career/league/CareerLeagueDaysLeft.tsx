import { useTranslation } from "@/i18n/useTranslation";

const DAY_MS = 24 * 60 * 60 * 1000;

type Props = { season: number; endsAt: number };

export function CareerLeagueDaysLeft({ season, endsAt }: Props) {
  const { t } = useTranslation();
  const days = Math.ceil((endsAt - Date.now()) / DAY_MS);
  return (
    <span className="career-season">
      <span>{t("career.league.season", { season })}</span>{" "}
      <span>{days > 1 ? t("career.league.daysLeft", { count: days }) : t("career.league.lastDay")}</span>
    </span>
  );
}
