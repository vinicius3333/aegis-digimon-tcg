import { useState, type ReactNode } from "react";
import { RoguelikePrizeTable } from "@/career/roguelike/RoguelikePrizeTable";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { note: string; victories: readonly string[]; wins?: number; children: ReactNode };

export function RoguelikePanel({ note, victories, wins, children }: Props) {
  const { t } = useTranslation();
  const [isShowingPrizes, setIsShowingPrizes] = useState(false);
  return (
    <section className="career-window career-fight__rival" aria-label={t("career.tab.roguelike")}>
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
      <dl>{children}</dl>
      {isShowingPrizes ? (
        <RoguelikePrizeTable victories={victories} wins={wins} onClose={() => setIsShowingPrizes(false)} />
      ) : null}
    </section>
  );
}
