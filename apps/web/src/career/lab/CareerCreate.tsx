import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { listCareerUnlocks } from "@aegis/shared/career/listCareerUnlocks";
import { useId, useMemo, useState } from "react";
import { CareerCardFace } from "@/career/CareerCardFace";
import { CareerCardFilter } from "@/career/cards/CareerCardFilter";
import { CareerCardFilterButton } from "@/career/cards/CareerCardFilterButton";
import type { CareerCardFilters } from "@/career/cards/CareerCardFilters";
import { filterCareerCards } from "@/career/cards/filterCareerCards";
import { CareerCompleteSet } from "@/career/lab/CareerCompleteSet";
import { CareerCreateButton } from "@/career/lab/CareerCreateButton";
import { listCareerCreations, type CareerCreation } from "@/career/lab/listCareerCreations";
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

type Selection = { creation: CareerCreation; index: number };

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
  const [selection, setSelection] = useState<Selection>();
  const { victories, arenaWins, starters, data } = profile;
  const owned = profile.collection.cards;
  const creations = useMemo(
    () => listCareerCreations({ owned, data, victories: listCareerUnlocks({ victories, arenaWins }), starters }),
    [owned, data, victories, arenaWins, starters],
  );
  const cards = creations.map(({ card }) => card);
  const counted = filterCareerCards({ cards, owned, filters: { ...filters, color: "" }, getCardName });
  const matches = new Set(
    counted.filter((card) => !filters.color || card.colors.some((color) => color === filters.color)),
  );
  const selected = selection?.creation;
  const filtered = creations.filter(({ card }) => matches.has(card) && card.cardId !== selected?.card.cardId);
  if (selection) {
    filtered.splice(selection.index, 0, selection.creation);
  }
  const shown = filtered.slice(0, limit);
  const active = selected ?? shown[0];

  function change(patch: Partial<CareerCardFilters>) {
    setLimit(SHOWN_CARDS);
    setSelection(undefined);
    setFilters((current) => ({ ...current, ...patch }));
  }

  async function create(amount: number) {
    if (!active) {
      return;
    }
    const { cardId } = active.card;
    setSelection(selection ?? { creation: active, index: 0 });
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
            counted={counted}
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
            setSelection(undefined);
          }}
        />
      ) : null}
      {active ? (
        <div className="career-desk__scroll">
          <fieldset className="career-create">
            <legend className="aegis-sr-only">{t("career.lab.create")}</legend>
            {shown.map(({ card, cost }, index) => (
              <label key={card.cardId}>
                <input
                  type="radio"
                  name={name}
                  value={card.cardId}
                  checked={card.cardId === active.card.cardId}
                  onChange={() => setSelection({ creation: { card, cost }, index })}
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
          {filtered.length > limit ? (
            <CareerButton onClick={() => setLimit(limit + SHOWN_CARDS)}>{t("ranked.deck.showMore")}</CareerButton>
          ) : null}
        </div>
      ) : (
        <p className="career-desk__text">{t("career.cards.empty")}</p>
      )}
      {active ? (
        <CareerCreateButton
          key={active.card.cardId}
          cardId={active.card.cardId}
          owned={owned[active.card.cardId] ?? 0}
          isMain
          cost={active.cost}
          data={data}
          busy={busy}
          onCreate={(amount) => void create(amount)}
        />
      ) : null}
    </>
  );
}
