import { getCareerDeckCards } from "@/career/getCareerDeckCards";
import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import { CareerLeagueBand } from "@aegis/shared/career/CareerLeagueBand";
import { releaseDateForSet } from "@aegis/shared/cards/cardPool";
import type { DeckFormat } from "@aegis/shared/deckFormat";
import { useMemo, useState } from "react";
import { careerDeckOrderPreference } from "@/career/careerDeckOrderPreference";
import { CareerDeckCard } from "@/career/decks/CareerDeckCard";
import { CareerDeckOrder } from "@/career/decks/CareerDeckOrder";
import { CareerDeckSource } from "@/career/decks/CareerDeckSource";
import type { CareerImportedDeck } from "@/career/decks/CareerImportedDeck";
import { getCareerDeckOwnership } from "@/career/decks/getCareerDeckOwnership";
import { getCareerAceCardId } from "@/career/decks/getCareerAceCardId";
import { getCareerNewestRegularSet } from "@/career/decks/getCareerNewestRegularSet";
import { sortCareerDeckEntries } from "@/career/decks/sortCareerDeckEntries";
import { getCareerFormatLabel } from "@/career/getCareerFormatLabel";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerPanelScene } from "@/career/shell/CareerPanelScene";
import { CareerSearchField } from "@/career/shell/CareerSearchField";
import { CareerSelect } from "@/career/shell/CareerSelect";
import { useCommunityCardLists } from "@/community/useCommunityCardLists";
import { displayCoverArt, type DeckListing } from "@/game/decks";
import { useFamousDecks } from "@/game/useFamousDecks";
import type { TranslationKey } from "@/i18n/translationTypes";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/decks/deckSource.css";

type Props = {
  image: string;
  source: { value: CareerDeckSource; titleKey: TranslationKey };
  accountDecks: readonly DeckListing[];
  owned: CareerCounts;
  formats: readonly DeckFormat[];
  initialFormat: DeckFormat;
  onPick: (picked: CareerImportedDeck) => void;
};

export function CareerDeckSourcePage({ image, source, accountDecks, owned, formats, initialFormat, onPick }: Props) {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [selectedFormat, setSelectedFormat] = useState<DeckFormat | undefined>(initialFormat);
  const format = selectedFormat ?? initialFormat;
  const cutoff = selectedFormat && releaseDateForSet(selectedFormat);
  const options: { value: string; label: string }[] = formats.map((value) => ({
    value,
    label: getCareerFormatLabel({ format: value, t }),
  }));
  if (!formats.includes(CareerLeagueBand.STANDARD.value)) {
    options.push({ value: "", label: t("career.league.allSets") });
  }
  const [order, setOrder] = useState(careerDeckOrderPreference.read);
  const isCommunity = source.value === CareerDeckSource.COMMUNITY.value;
  const isFamous = source.value === CareerDeckSource.FAMOUS.value;
  const community = useCommunityCardLists({
    enabled: isCommunity,
    search,
    through: cutoff ? selectedFormat : undefined,
  });
  const famous = useFamousDecks();
  const siteDecks = source.value === CareerDeckSource.ACCOUNT.value ? accountDecks : famous?.decks;
  const decks = isCommunity ? community.decks : siteDecks;
  const famousSets = useMemo(
    () =>
      new Map(
        famous?.groups.flatMap(({ collection, decks: played }) =>
          played.map(
            (deck) => [deck.id, { set: collection, releaseDate: releaseDateForSet(collection) ?? "" }] as const,
          ),
        ),
      ),
    [famous],
  );
  const entries = useMemo(
    () =>
      decks
        ?.filter((deck) => deck.mainDeck.length > 0)
        .flatMap((deck) => {
          const newestSet = isFamous
            ? famousSets.get(deck.id)
            : getCareerNewestRegularSet({ cardIds: getCareerDeckCards(deck) });
          if (cutoff && newestSet && newestSet.releaseDate > cutoff) {
            return [];
          }
          return [{ deck, ...getCareerDeckOwnership({ deck, owned }), newestSet }];
        }),
    [decks, owned, cutoff, isFamous, famousSets],
  );
  const ranked = useMemo(() => entries && sortCareerDeckEntries({ entries, order }), [entries, order]);
  const wanted = search.trim().toLocaleLowerCase();
  const shown = isCommunity ? ranked : ranked?.filter(({ deck }) => deck.name.toLocaleLowerCase().includes(wanted));

  function getStatus(): string | undefined {
    if (community.hasFailed) {
      return t("community.loadError");
    }
    if (!shown) {
      return t("common.loading");
    }
    return shown.length === 0 ? t("lobby.noSearchResults") : undefined;
  }

  function changeOrder(value: string) {
    const next = value as CareerDeckOrder;
    careerDeckOrderPreference.save(next);
    setOrder(next);
  }

  const status = getStatus();
  return (
    <CareerPanelScene image={image} label={t(source.titleKey)}>
      <CareerSearchField label={t("lobby.searchDecks")} value={search} onChange={setSearch}>
        {options.length > 1 ? (
          <CareerSelect
            label={t("career.cards.set")}
            value={selectedFormat ?? ""}
            options={options}
            onChange={(value) => setSelectedFormat(formats.find((entry) => entry === value))}
          />
        ) : null}
        <CareerSelect
          label={t("library.sort")}
          value={order}
          options={Object.values(CareerDeckOrder).map(({ value, titleKey }) => ({ value, label: t(titleKey) }))}
          onChange={changeOrder}
        />
      </CareerSearchField>
      <div key={selectedFormat ?? ""} className="career-deck-source career-desk__scroll">
        <ul className="career-deck-cards">
          {shown?.map(({ deck, ownedLabel, newestSet }) => (
            <li key={deck.id}>
              <CareerDeckCard
                cardId={deck.coverCardId ?? getCareerAceCardId({ cardIds: deck.mainDeck })}
                artId={deck.coverCardId ? displayCoverArt(deck) : undefined}
                name={deck.name}
                color={deck.color}
                chips={
                  <span className="career-badge">
                    {t("career.cards.showOwned")} {ownedLabel}
                  </span>
                }
                onOpen={() => onPick({ deck, format })}
              >
                {newestSet ? <span className="career-deck-card__set">{newestSet.set}</span> : null}
              </CareerDeckCard>
            </li>
          ))}
        </ul>
        {status ? (
          <p className="career-desk__text" role="status">
            {status}
          </p>
        ) : null}
        {community.hasFailed ? <CareerButton onClick={community.retry}>{t("career.retry")}</CareerButton> : null}
        {community.hasMore && !community.hasFailed ? (
          <CareerButton disabled={community.isLoading} onClick={community.loadMore}>
            {t("community.loadMore")}
          </CareerButton>
        ) : null}
      </div>
    </CareerPanelScene>
  );
}
