import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { HudIcon } from "@/career/shell/HudIcon";
import { CareerDialog } from "@/career/shell/CareerDialog";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { onClose: () => void };

export function CareerLeagueRules({ onClose }: Props) {
  const { t } = useTranslation();
  return (
    <CareerDialog className="career-league-rules" title={t("career.league.sets")} onClose={onClose}>
      <div className="career-dialog__scroll career-league-rules__body">
        <p>{t("career.league.formatHint")}</p>
        <p>{t("career.league.pairLimit", { count: careerEconomy.leagueRatedGamesPerPair })}</p>
        <p className="career-league-rules__reward">
          <HudIcon name="gift" size={30} />
          <span>{t("career.league.perkAfter")}</span>
        </p>
      </div>
    </CareerDialog>
  );
}
