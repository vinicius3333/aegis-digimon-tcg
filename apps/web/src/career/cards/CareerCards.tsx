import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { listCareerUnlocks } from "@aegis/shared/career/listCareerUnlocks";
import { useMemo, useState } from "react";
import { CareerCardDetail } from "@/career/cards/CareerCardDetail";
import { CareerCardFilter } from "@/career/cards/CareerCardFilter";
import { CareerCardFilterButton } from "@/career/cards/CareerCardFilterButton";
import { CareerCardFilterFields } from "@/career/cards/CareerCardFilterFields";
import type { CareerCardFilters } from "@/career/cards/CareerCardFilters";
import { CareerCardGrid } from "@/career/cards/CareerCardGrid";
import { filterCareerCards } from "@/career/cards/filterCareerCards";
import { listCareerCards } from "@/career/cards/listCareerCards";
import { CareerProgressBar } from "@/career/CareerProgressBar";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";
import { CareerDeckTabs } from "@/career/decks/CareerDeckTabs";
import { CareerScene } from "@/career/shell/CareerScene";
import { HudAmount } from "@/career/shell/HudAmount";
import { CareerSearchField } from "@/career/shell/CareerSearchField";
import type { RunCareerAction } from "@/career/useCareer";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/cards/cards.css";

type Props = {
  profile: CareerProfile;
  busy: boolean;
  run: RunCareerAction;
  onNotice: (message: string) => void;
  onNavigate: (route: CareerRoute) => void;
};

export function CareerCards({ profile, busy, run, onNotice, onNavigate }: Props) {
  const { t } = useTranslation();
  const getCardName = useTranslatedCardName();
  const [filters, setFilters] = useState<CareerCardFilters>({
    set: "",
    color: "",
    show: CareerCardFilter.OWNED.value,
    query: "",
  });
  const [selectedId, setSelectedId] = useState<string>();
  const { victories, arenaWins, starters } = profile;
  const owned = profile.collection.cards;
  const unlocks = useMemo(() => listCareerUnlocks({ victories, arenaWins }), [victories, arenaWins]);
  const cards = useMemo(() => listCareerCards({ owned, victories: unlocks, starters }), [owned, unlocks, starters]);
  const sets = [...new Set(cards.map((card) => card.set))];
  const inSet = cards.filter((card) => filters.set === "" || card.set === filters.set);
  const ownedInSet = inSet.filter((card) => (owned[card.cardId] ?? 0) > 0);
  const shown = filterCareerCards({ cards, owned, filters, getCardName });
  const ownedText = t("career.cards.owned", { owned: ownedInSet.length, total: inSet.length });

  function change(patch: Partial<CareerCardFilters>) {
    setFilters((current) => ({ ...current, ...patch }));
  }

  const fields = { filters, sets, counted: ownedInSet, onChange: change };

  return (
    <CareerScene className="career-binder" image={getCityStillPath({ name: "lab" })}>
      <section className="career-window career-cards" aria-label={t("career.tab.cards")}>
        <CareerDeckTabs current={CareerSection.CARDS.value} onNavigate={onNavigate} />
        <div className="career-cards__top">
          <div className="career-cards__owned">
            <HudAmount icon="card" value={`${ownedInSet.length}/${inSet.length}`} label={ownedText} />
            <CareerProgressBar value={ownedInSet.length} maximum={inSet.length} label={ownedText} />
          </div>
          <CareerSearchField value={filters.query} onChange={(query) => change({ query })}>
            <CareerCardFilterButton {...fields} shownCount={shown.length} />
          </CareerSearchField>
        </div>
        <div className="career-cards__filters">
          <CareerCardFilterFields {...fields} />
        </div>
        <div className="career-cards__album" key={Object.values(filters).join("|")}>
          {shown.length > 0 ? (
            <CareerCardGrid cards={shown} owned={owned} onSelect={setSelectedId} />
          ) : (
            <p>{t("career.cards.empty")}</p>
          )}
        </div>
      </section>
      {selectedId ? (
        <CareerCardDetail
          key={selectedId}
          cardId={selectedId}
          profile={profile}
          busy={busy}
          run={run}
          onNotice={onNotice}
          onClose={() => setSelectedId(undefined)}
        />
      ) : null}
    </CareerScene>
  );
}
