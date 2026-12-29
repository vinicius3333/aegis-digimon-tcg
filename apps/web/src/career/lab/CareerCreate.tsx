import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { useId, useMemo, useState } from "react";
import { CareerCardFace } from "@/career/CareerCardFace";
import { CareerCardFilter } from "@/career/cards/CareerCardFilter";
import { CareerCardFilterButton } from "@/career/cards/CareerCardFilterButton";
import type { CareerCardFilters } from "@/career/cards/CareerCardFilters";
import { filterCareerCards } from "@/career/cards/filterCareerCards";
import { CareerCompleteSet } from "@/career/lab/CareerCompleteSet";
import { CareerCreateButton } from "@/career/lab/CareerCreateButton";
import { listCareerCreations } from "@/career/lab/listCareerCreations";
import { useCareerCrafting } from "@/career/lab/useCareerCrafting";
import { prepareFlight } from "@/career/result/prepareFlight";
import { CareerButton } from "@/career/shell/CareerButton";
import { HudIcon } from "@/career/shell/HudIcon";
import { CareerSearchField } from "@/career/shell/CareerSearchField";
import { HudAmount } from "@/career/shell/HudAmount";
import type { RunCareerAction } from "@/career/useCareer";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";

const SHOWN_CARDS = 12;

type Props = {
  profile: CareerProfile;
  busy: boolean;
  run: RunCareerAction;
  onNotice: (message: string) => void;
};

type CreateParams = { cardId: string; amount: number };

export function CareerCreate({ profile, busy, run, onNotice }: Props) {
  const { t, locale } = useTranslation();
  const getCardName = useTranslatedCardName();
  const crafting = useCareerCrafting({ run, onNotice });
  const name = useId();
  const [filters, setFilters] = useState<CareerCardFilters>({
    set: "",
    color: "",
    show: CareerCardFilter.ALL.value,
    query: "",
  });
  const [isCompleting, setIsCompleting] = useState(false);
  const [limit, setLimit] = useState(SHOWN_CARDS);
  const [selectedId, setSelectedId] = useState<string>();
  const { victories, starters, data } = profile;
  const owned = profile.collection.cards;
  const [inventory, setInventory] = useState({ owned, data });
  const creations = useMemo(
    () => listCareerCreations({ ...inventory, victories, starters }),
    [inventory, victories, starters],
  );
  const cards = creations.map(({ card }) => card);
  const matches = new Set(filterCareerCards({ cards, owned: inventory.owned, filters, getCardName }));
  const shown = creations.filter(({ card }) => matches.has(card)).slice(0, limit);
  const selected = shown.find(({ card }) => card.cardId === selectedId) ?? shown[0];

  function change(patch: Partial<CareerCardFilters>) {
    setLimit(SHOWN_CARDS);
    setInventory({ owned, data });
    setFilters((current) => ({ ...current, ...patch }));
  }

  async function create({ cardId, amount }: CreateParams) {
    const fly = prepareFlight({
      from: ".career-create :checked + .career-card-face",
      to: ".career-bar__place img",
      amount,
    });
    if (await crafting.create({ cardId, amount, owned: owned[cardId] ?? 0 })) {
      fly();
    }
  }

  return (
    <>
      <div className="career-create-tools">
        <button
          type="button"
          className="career-chip-button"
          disabled={busy}
          aria-haspopup="dialog"
          onClick={() => setIsCompleting(true)}
        >
          <HudIcon name="decks" size={22} />
          {t("career.lab.completeSet")}
        </button>
        <CareerSearchField value={filters.query} onChange={(query) => change({ query })}>
          <CareerCardFilterButton
            filters={filters}
            sets={[...new Set(cards.map(({ set }) => set))]}
            counted={cards.filter(({ set }) => filters.set === "" || set === filters.set)}
            shownCount={matches.size}
            onChange={change}
          />
        </CareerSearchField>
      </div>
      {isCompleting ? (
        <CareerCompleteSet
          profile={profile}
          busy={busy}
          initialSet={filters.set}
          onCreate={(missing) => crafting.createAll({ cards: missing, owned })}
          onClose={() => {
            setIsCompleting(false);
            setInventory({ owned, data });
          }}
        />
      ) : null}
      {selected ? (
        <div className="career-desk__scroll">
          <fieldset className="career-create">
            <legend className="aegis-sr-only">{t("career.lab.create")}</legend>
            {shown.map(({ card, cost }) => (
              <label key={card.cardId}>
                <input
                  type="radio"
                  name={name}
                  value={card.cardId}
                  checked={card.cardId === selected.card.cardId}
                  onChange={() => setSelectedId(card.cardId)}
                />
                <CareerCardFace cardId={card.cardId} decorative />
                <span>{getCardName(card.cardId)}</span>
                <span className="career-create__code">
                  {card.cardId} <b>×{owned[card.cardId] ?? 0}</b>
                </span>
                <small>
                  <HudAmount
                    icon="data"
                    size={16}
                    value={cost.toLocaleString(locale)}
                    label={t("career.data", { count: cost.toLocaleString(locale) })}
                  />
                </small>
              </label>
            ))}
          </fieldset>
          {matches.size > limit ? (
            <CareerButton onClick={() => setLimit(limit + SHOWN_CARDS)}>{t("ranked.deck.showMore")}</CareerButton>
          ) : null}
        </div>
      ) : (
        <p className="career-desk__text">{t("career.cards.empty")}</p>
      )}
      {selected ? (
        <CareerCreateButton
          key={selected.card.cardId}
          cardId={selected.card.cardId}
          owned={owned[selected.card.cardId] ?? 0}
          isMain
          cost={selected.cost}
          data={data}
          busy={busy}
          onCreate={(amount) => void create({ cardId: selected.card.cardId, amount })}
        />
      ) : null}
    </>
  );
}
