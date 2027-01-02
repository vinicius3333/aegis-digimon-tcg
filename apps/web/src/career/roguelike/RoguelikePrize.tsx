import type { RoguelikeClaimResult } from "@aegis/shared/roguelike/RoguelikeClaimResult";
import { useId } from "react";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";
import { CareerRewardTiles } from "@/career/result/CareerRewardTiles";
import { listResultCues } from "@/career/result/listResultCues";
import { useStagedResult } from "@/career/result/useStagedResult";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerScene } from "@/career/shell/CareerScene";
import { moveMenuFocus } from "@/career/shell/moveMenuFocus";
import { useTranslation } from "@/i18n/useTranslation";

type Props = {
  prize: RoguelikeClaimResult["prize"];
  wins: number;
  busy: boolean;
  onStart: () => void;
  onNavigate: (route: CareerRoute) => void;
};

export function RoguelikePrize({ prize, wins, busy, onStart, onNavigate }: Props) {
  const { t } = useTranslation();
  const titleId = useId();
  const packIds = Object.keys(prize.packs);
  const isSettled = useStagedResult({
    cues: listResultCues({
      won: true,
      bits: prize.bits,
      data: prize.data,
      packKinds: packIds.length,
      goalMet: false,
      hasMissionPrize: false,
    }),
  });
  return (
    <CareerScene
      className={isSettled ? "career-result career-result--settled" : "career-result"}
      image={getCityStillPath({ name: "result" })}
    >
      <h2 id={titleId} className="career-banner" data-won data-clear>
        <span>{t("roguelike.prize.title")}</span>
      </h2>
      <section className="career-window career-result__card arena-result" aria-labelledby={titleId}>
        <p className="arena-result__line">{t("roguelike.prize.wins", { wins })}</p>
        <CareerRewardTiles {...prize} isSettled={isSettled} />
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
          <CareerButton isMain={packIds.length === 0} disabled={busy} onClick={onStart}>
            {t("roguelike.again")}
          </CareerButton>
        </div>
      </section>
    </CareerScene>
  );
}
