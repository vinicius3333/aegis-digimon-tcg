import type { ReactNode } from "react";
import { useTranslation } from "@/i18n/useTranslation";
import { EGG_TARGET } from "@/screens/deckCounts";

type Props = { cover: ReactNode; mainCount: number; mainTarget: number; eggCount: number };

export function DeckBoxFace({ cover, mainCount, mainTarget, eggCount }: Props) {
  const { t } = useTranslation();
  return (
    <>
      <span className="deck-box__cover" aria-hidden="true">
        {cover}
      </span>
      <span className="deck-box__counts">
        <strong data-done={mainCount === mainTarget}>
          {mainCount}/{mainTarget}
        </strong>
        <small data-done={eggCount === EGG_TARGET}>
          {t("deck.egg")} {eggCount}/{EGG_TARGET}
        </small>
      </span>
      <img src="/career-hud/icons/chart.webp" alt="" width={28} height={28} draggable={false} />
    </>
  );
}
