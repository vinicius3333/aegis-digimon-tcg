import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { CareerMatchKind } from "@aegis/shared/career/CareerMatchKind";
import { CareerMatchOutcome } from "@aegis/shared/career/CareerMatchOutcome";
import type { CareerMatchReward } from "@aegis/shared/career/CareerMatchReward";
import { useId } from "react";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";
import { CareerRewardTiles } from "@/career/result/CareerRewardTiles";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerScene } from "@/career/shell/CareerScene";
import { moveMenuFocus } from "@/career/shell/moveMenuFocus";
import type { TranslationKey } from "@/i18n/translationTypes";
import { useTranslation } from "@/i18n/useTranslation";

const titleKeys: Record<CareerMatchOutcome, TranslationKey> = {
  [CareerMatchOutcome.WIN.value]: "career.result.youWon",
  [CareerMatchOutcome.LOSS.value]: "career.result.youLost",
  [CareerMatchOutcome.DRAW.value]: "overlay.draw",
};

type Props = { match: CareerMatchReward; onNavigate: (route: CareerRoute) => void };

export function CareerMatchResult({ match, onNavigate }: Props) {
  const { t, locale } = useTranslation();
  const titleId = useId();
  const { kind, outcome, opponentName, bits, packs, ratingChange, isPaid } = match;
  const isRanked = kind === CareerMatchKind.RANKED.value;
  const packIds = Object.keys(packs);
  return (
    <CareerScene className="career-result" image={getCityStillPath({ name: "result" })}>
      <h2
        id={titleId}
        className="career-banner"
        data-won={outcome === CareerMatchOutcome.WIN.value || undefined}
        data-draw={outcome === CareerMatchOutcome.DRAW.value || undefined}
      >
        <span>{t(titleKeys[outcome])}</span>
      </h2>
      <section className="career-window career-result__card" aria-labelledby={titleId}>
        <div className="career-result__line career-result__match">
          <p>{t("careerPlayers.result.opponent", { name: opponentName ?? t("bugForum.formerPlayer") })}</p>
          {isRanked ? (
            <p>
              <strong>{ratingChange.toLocaleString(locale, { signDisplay: "exceptZero" })}</strong>{" "}
              {t("career.league.points")}
            </p>
          ) : null}
        </div>
        {isPaid ? (
          <CareerRewardTiles bits={bits} data={0} packs={packs} goalPacks={0} />
        ) : (
          <p className="career-result__unpaid">
            {t("careerPlayers.result.unpaid", { count: careerEconomy.leagueRatedGamesPerPair })}
          </p>
        )}
        <div className="career-result__commands" onKeyDown={moveMenuFocus}>
          {packIds.length > 0 ? (
            <CareerButton
              isMain
              icon="booster"
              packIds={packIds}
              onClick={() => onNavigate({ section: CareerSection.BOOSTERS.value })}
            >
              {t("career.result.packs")}
            </CareerButton>
          ) : null}
          <CareerButton
            isMain={packIds.length === 0}
            onClick={() => onNavigate({ section: isRanked ? CareerSection.LEAGUE.value : CareerSection.FRIENDS.value })}
          >
            {isRanked ? t("careerPlayers.result.toRanked") : t("careerPlayers.result.toFriends")}
          </CareerButton>
        </div>
      </section>
    </CareerScene>
  );
}
