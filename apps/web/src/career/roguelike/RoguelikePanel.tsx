import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { listCareerUnlocks } from "@aegis/shared/career/listCareerUnlocks";
import type { RoguelikeRun } from "@aegis/shared/roguelike/RoguelikeRun";
import { useState, type ReactNode } from "react";
import { RoguelikePrizeRow } from "@/career/roguelike/RoguelikePrizeRow";
import { RoguelikePrizeTable } from "@/career/roguelike/RoguelikePrizeTable";
import { RoguelikeUnlock } from "@/career/roguelike/RoguelikeUnlock";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";

type Props = {
  note: string;
  run: Pick<RoguelikeRun, "wins" | "fullGames">;
  profile: Pick<CareerProfile, "victories" | "arenaWins">;
  wins?: number;
  children?: ReactNode;
};

export function RoguelikePanel({ note, run, profile, wins, children }: Props) {
  const { t } = useTranslation();
  const victories = listCareerUnlocks(profile);
  const [isShowingPrizes, setIsShowingPrizes] = useState(false);
  return (
    <section className="career-window career-fight__rival" aria-label={t("career.tab.roguelike")}>
      {children}
      <div className="career-fight__scout">
        <p>{note}</p>
        <button
          type="button"
          className="career-chip-button"
          data-pad="details"
          aria-haspopup="dialog"
          onClick={() => {
            playSound("nav");
            setIsShowingPrizes(true);
          }}
        >
          {t("roguelike.prize.all")}
        </button>
      </div>
      <RoguelikePrizeRow run={run} victories={victories} />
      <RoguelikeUnlock profile={profile} />
      {isShowingPrizes ? (
        <RoguelikePrizeTable victories={victories} wins={wins} onClose={() => setIsShowingPrizes(false)} />
      ) : null}
    </section>
  );
}
