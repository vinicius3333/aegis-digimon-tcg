import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { CareerTabs } from "@/career/shell/CareerTabs";
import { useTranslation } from "@/i18n/useTranslation";

type DeckSection = typeof CareerSection.DECKS.value | typeof CareerSection.CARDS.value;

type Props = { current: DeckSection; onNavigate: (route: CareerRoute) => void };

export function CareerDeckTabs({ current, onNavigate }: Props) {
  const { t } = useTranslation();
  return (
    <CareerTabs
      label={t("career.decks.title")}
      tabs={[
        { value: CareerSection.DECKS.value, label: t("career.home.decks") },
        { value: CareerSection.CARDS.value, label: t("career.tab.cards") },
      ]}
      value={current}
      onChange={(section) => onNavigate({ section })}
    />
  );
}
