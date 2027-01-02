import type { CareerShopStarterEntry } from "@aegis/shared/career/CareerShopStarter";
import type { ReactNode } from "react";
import { CareerDeckView } from "@/career/deckView/CareerDeckView";
import { expandCareerCounts } from "@/career/deckView/expandCareerCounts";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { starter: CareerShopStarterEntry; onClose: () => void; children: ReactNode };

export function CareerStarterDeckView({ starter, onClose, children }: Props) {
  const { t } = useTranslation();
  return (
    <CareerDeckView
      title={starter.deckName}
      line={"digimon" in starter ? t(`career.start.${starter.value}`) : `ST-${starter.productId.slice(2)}`}
      deck={{
        name: starter.deckName,
        mainDeck: expandCareerCounts(starter.main),
        eggDeck: expandCareerCounts(starter.eggs),
      }}
      onClose={onClose}
    >
      {children}
    </CareerDeckView>
  );
}
