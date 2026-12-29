import type { CareerLeague, CareerLeagueJoin, CareerProfile } from "@aegis/shared/career/CareerContracts";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { CareerLeagueBand } from "@aegis/shared/career/CareerLeagueBand";
import { getCareerLeaguePackLimit } from "@aegis/shared/career/getCareerLeaguePackLimit";
import { useMemo, useState } from "react";
import { CareerCardFace } from "@/career/CareerCardFace";
import { careerDeckPreference } from "@/career/careerDeckPreference";
import { getCareerAceCardId } from "@/career/decks/getCareerAceCardId";
import { CareerDeckView } from "@/career/deckView/CareerDeckView";
import { CareerStarterDeckView } from "@/career/deckView/CareerStarterDeckView";
import { getCareerDeckProblemText } from "@/career/getCareerDeckProblemText";
import { getCareerFormatLabel } from "@/career/getCareerFormatLabel";
import { CareerLeagueDaysLeft } from "@/career/league/CareerLeagueDaysLeft";
import { CareerStarterCards } from "@/career/league/CareerStarterCards";
import { LeagueDeckSource } from "@/career/league/LeagueDeckSource";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerTabs } from "@/career/shell/CareerTabs";
import { HudIcon } from "@/career/shell/HudIcon";
import { playSound } from "@/design/sound";
import type { DeckListing } from "@/game/decks";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";

type Props = {
  league: CareerLeague;
  profile: CareerProfile;
  accountDecks: readonly DeckListing[];
  busy: boolean;
  onJoin: (choice: CareerLeagueJoin) => void;
};

const { JOURNEY, ACCOUNT, STARTER } = LeagueDeckSource;

export function CareerLeagueWelcome({ league, profile, accountDecks, busy, onJoin }: Props) {
  const { t } = useTranslation();
  const getCardName = useTranslatedCardName();
  const { mergedSeason, collection } = profile;
  const tabs = Object.values(LeagueDeckSource)
    .filter(
      ({ value }) =>
        (value !== JOURNEY.value || collection.decks.length) && (value !== ACCOUNT.value || accountDecks.length),
    )
    .map(({ value, label }) => ({ value, label: t(label) }));
  const [source, setSource] = useState<LeagueDeckSource>(tabs[0]!.value);
  const [selectedId, setSelectedId] = useState<string>();
  const [chosen, setChosen] = useState<CareerStarter>(CareerStarter.AGUMON.value);
  const [isDeckOpen, setIsDeckOpen] = useState(false);
  const starter = Object.values(CareerStarter).find(({ value }) => value === chosen)!;
  const isStarter = source === STARTER.value;
  const decks = source === ACCOUNT.value ? accountDecks : collection.decks;
  const entries = useMemo(() => {
    const active = source === JOURNEY.value ? careerDeckPreference.read(CareerScope.JOURNEY.value) : undefined;
    return decks
      .map((deck) => {
        const format = CareerLeagueBand.STANDARD.value;
        const problem = getCareerDeckProblemText({ deck, owned: collection.cards, format, t, getCardName });
        const cover = getCareerAceCardId({ cardIds: deck.mainDeck });
        return { deck, format, problem, cover };
      })
      .sort(
        (a, b) =>
          Number(!!a.problem) - Number(!!b.problem) ||
          Number(b.deck.id === active) - Number(a.deck.id === active) ||
          (b.deck.updatedAt ?? 0) - (a.deck.updatedAt ?? 0),
      );
  }, [decks, source, collection.cards, t, getCardName]);
  const selected = entries.find(({ deck }) => deck.id === selectedId) ?? entries[0];
  const name = isStarter ? starter.deckName : selected?.deck.name;
  const join = (
    <CareerButton
      isMain
      disabled={busy || (!isStarter && (!selected || !!selected.problem))}
      onClick={() => {
        if (isStarter) {
          onJoin({ starter: chosen });
        } else if (selected && !selected.problem) {
          const { id, name: deckName, mainDeck, eggDeck } = selected.deck;
          const expectedDeck = { name: deckName, mainDeck, eggDeck };
          onJoin(source === ACCOUNT.value ? { accountDeckId: id, expectedDeck } : { deckId: id, expectedDeck });
        }
      }}
    >
      {t("career.league.join", { name: name ?? "" })}
    </CareerButton>
  );
  return (
    <section className="career-window career-join" aria-labelledby="career-join-title">
      <header>
        <CareerLeagueDaysLeft season={league.season} endsAt={league.endsAt} />
        <span>
          <HudIcon name="booster" size={21} />
          {t("career.league.perkPacks", { count: getCareerLeaguePackLimit({ week: league.week }) })}
        </span>
      </header>
      <h2 id="career-join-title">{t("career.league.pickDeck")}</h2>
      {mergedSeason === null ? null : <p>{t("career.league.merged", { season: mergedSeason })}</p>}
      <div className="career-join__tabs">
        <CareerTabs
          label={t("career.league.pickDeck")}
          tabs={tabs}
          value={source}
          onChange={(next) => {
            setSource(next);
            setSelectedId(undefined);
          }}
        />
      </div>
      {isStarter ? (
        <CareerStarterCards value={chosen} onChange={setChosen} />
      ) : (
        <div className="career-join__choices" key={source} role="group" aria-label={t("career.deck.own")}>
          {entries.map(({ deck, format, cover, problem }) => (
            <button
              key={deck.id}
              type="button"
              aria-pressed={deck.id === selected?.deck.id}
              onClick={() => {
                playSound("nav");
                setSelectedId(deck.id);
              }}
            >
              {cover ? <CareerCardFace cardId={cover} decorative /> : <HudIcon name="decks" size={36} />}
              <span>
                <strong>{deck.name}</strong>
                <small data-problem={!!problem || undefined}>{problem ?? getCareerFormatLabel({ format, t })}</small>
              </span>
              {deck.id === selected?.deck.id ? <HudIcon name={problem ? "alert" : "check"} /> : null}
            </button>
          ))}
        </div>
      )}
      <div className="career-join__deck">
        <p>{isStarter ? t(`career.start.${starter.value}`) : t("career.league.copyHint")}</p>
        <button
          type="button"
          className="career-chip-button"
          aria-haspopup="dialog"
          onClick={() => {
            playSound("nav");
            setIsDeckOpen(true);
          }}
        >
          {t("deck.exportTabText")}
        </button>
      </div>
      {join}
      {isDeckOpen && isStarter ? (
        <CareerStarterDeckView starter={starter} scope={CareerScope.LEAGUE.value} onClose={() => setIsDeckOpen(false)}>
          {join}
        </CareerStarterDeckView>
      ) : null}
      {isDeckOpen && !isStarter && selected ? (
        <CareerDeckView
          title={selected.deck.name}
          deck={selected.deck}
          format={selected.format}
          line={selected.problem}
          onClose={() => setIsDeckOpen(false)}
        >
          {join}
        </CareerDeckView>
      ) : null}
    </section>
  );
}
