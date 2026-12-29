import { CareerScope } from "@aegis/shared/career/CareerScope";
import { getCareerStarterMain } from "@aegis/shared/career/getCareerStarterMain";
import type { CareerShopStarterEntry } from "@aegis/shared/career/CareerShopStarter";
import type { ReactNode } from "react";
import { CareerDeckView } from "@/career/deckView/CareerDeckView";
import { expandCareerCounts } from "@/career/deckView/expandCareerCounts";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { starter: CareerShopStarterEntry; scope?: CareerScope; onClose: () => void; children: ReactNode };

export function CareerStarterDeckView({ starter, scope = CareerScope.JOURNEY.value, onClose, children }: Props) {
  const { t } = useTranslation();
  return (
    <CareerDeckView
      title={starter.deckName}
      line={"digimon" in starter ? t(`career.start.${starter.value}`) : `ST-${starter.productId.slice(2)}`}
      deck={{
        name: starter.deckName,
        mainDeck: expandCareerCounts(getCareerStarterMain({ starter, scope })),
        eggDeck: expandCareerCounts(starter.eggs),
      }}
      onClose={onClose}
    >
      {children}
    </CareerDeckView>
  );
}
