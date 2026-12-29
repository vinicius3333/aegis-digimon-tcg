import type { CareerFoe, CareerRegion } from "@aegis/shared/career/CareerRegion";
import { useCallback, useEffect, useState } from "react";
import { careerApi, type CareerFoeDeck } from "@/career/careerApi";
import { CareerDeckView } from "@/career/deckView/CareerDeckView";
import { CareerButton } from "@/career/shell/CareerButton";
import { getRivalLineKey } from "@/career/talk/getRivalLineKey";
import { RivalMoment } from "@/career/talk/RivalMoment";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { foe: CareerFoe; region: CareerRegion; onClose: () => void };

export function CareerFoeDeckView({ foe, region, onClose }: Props) {
  const { t } = useTranslation();
  const [cards, setCards] = useState<CareerFoeDeck>();
  const [hasFailed, setHasFailed] = useState(false);
  const name = t("career.deck.of", { name: foe.name });

  const load = useCallback(async () => {
    setHasFailed(false);
    try {
      setCards(await careerApi.loadFoeDeck(foe.id));
    } catch {
      setHasFailed(true);
    }
  }, [foe.id]);

  useEffect(() => void load(), [load]);

  return (
    <CareerDeckView
      title={t("career.fight.rivalDeck")}
      line={t(getRivalLineKey({ foeId: foe.id, moment: RivalMoment.HINT.value }))}
      deck={cards && { name, ...cards }}
      format={region.format}
      status={
        hasFailed ? (
          <CareerButton isMain onClick={() => void load()}>
            {t("career.retry")}
          </CareerButton>
        ) : (
          <p role="status">{t("common.loading")}</p>
        )
      }
      onClose={onClose}
    />
  );
}
