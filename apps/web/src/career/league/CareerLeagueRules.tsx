import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { getCareerPacksText } from "@/career/result/getCareerPacksText";
import { HudIcon } from "@/career/shell/HudIcon";
import { CareerDialog } from "@/career/shell/CareerDialog";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { onClose: () => void };

export function CareerLeagueRules({ onClose }: Props) {
  const { t, locale } = useTranslation();
  return (
    <CareerDialog className="career-league-rules" title={t("careerPlayers.league.rules")} onClose={onClose}>
      <div className="career-dialog__scroll career-league-rules__body">
        <p>{t("career.league.formatHint")}</p>
        <p>{t("career.league.pairLimit", { count: careerEconomy.leagueRatedGamesPerPair })}</p>
        <div className="career-league-rules__reward">
          <HudIcon name="bits" size={30} />
          <ul>
            <li>
              {t("careerPlayers.league.win", {
                bits: careerEconomy.leagueWinBits.toLocaleString(locale),
                packs: getCareerPacksText({ count: careerEconomy.leagueWinPacks, t }),
              })}
            </li>
            <li>
              {t("careerPlayers.league.loss", {
                bits: careerEconomy.leagueLossBits.toLocaleString(locale),
                turn: careerEconomy.lossMinimumTurns,
              })}
            </li>
            <li>{t("careerPlayers.league.limit", { count: careerEconomy.leagueRatedGamesPerPair })}</li>
          </ul>
        </div>
        <p className="career-league-rules__reward">
          <HudIcon name="gift" size={30} />
          <span>{t("career.league.perkAfter")}</span>
        </p>
      </div>
    </CareerDialog>
  );
}
