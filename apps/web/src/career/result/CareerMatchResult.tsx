import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { CareerMatchOutcome } from "@aegis/shared/career/CareerMatchOutcome";
import type { CareerMatchReward } from "@aegis/shared/career/CareerMatchReward";
import { useId } from "react";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";
import { CareerResultDetails } from "@/career/result/CareerResultDetails";
import { CareerRewardTiles } from "@/career/result/CareerRewardTiles";
import { listResultCues } from "@/career/result/listResultCues";
import { useStagedResult } from "@/career/result/useStagedResult";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerScene } from "@/career/shell/CareerScene";
import { HudIcon } from "@/career/shell/HudIcon";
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
  const { outcome, opponentName, bits, missionBits = 0, data = 0, packs, isPaid } = match;
  const packIds = Object.keys(packs);
  const won = outcome === CareerMatchOutcome.WIN.value;
  const isSettled = useStagedResult({
    cues: listResultCues({
      won,
      bits: isPaid ? bits : 0,
      data: isPaid ? data : 0,
      packKinds: isPaid ? packIds.length : 0,
      goalMet: false,
      hasMissionPrize: missionBits > 0,
    }),
  });
  return (
    <CareerScene
      className={isSettled ? "career-result career-result--settled" : "career-result"}
      image={getCityStillPath({ name: "result" })}
    >
      <h2
        id={titleId}
        className="career-banner"
        data-won={won || undefined}
        data-draw={outcome === CareerMatchOutcome.DRAW.value || undefined}
      >
        <span>{t(titleKeys[outcome])}</span>
      </h2>
      <section className="career-window career-result__card" aria-labelledby={titleId}>
        <CareerResultDetails
          matchId={match.matchId}
          line={t("careerPlayers.result.opponent", { name: opponentName ?? t("bugForum.formerPlayer") })}
        />
        {isPaid ? (
          <CareerRewardTiles bits={bits} data={data} packs={packs} isSettled={isSettled} />
        ) : (
          <p className="career-result__unpaid">
            {t("careerPlayers.result.unpaid", { count: careerEconomy.paidMatchesPerPair })}
          </p>
        )}
        {missionBits > 0 ? (
          <p className="career-rewards__mark">
            <HudIcon name="missions" size={20} />
            {t("career.mission.title")}: {t("career.mission.paid", { bits: missionBits.toLocaleString(locale) })}
          </p>
        ) : null}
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
            onClick={() => onNavigate({ section: CareerSection.FRIENDS.value })}
          >
            {t("careerPlayers.result.toFriends")}
          </CareerButton>
        </div>
      </section>
    </CareerScene>
  );
}
