import { getCareerDeckOwnership } from "@/career/decks/getCareerDeckOwnership";
import { listJourneyDecksForLeague } from "@/career/league/listJourneyDecksForLeague";
import type { CareerDeck, CareerLeague } from "@aegis/shared/career/CareerContracts";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import { CareerLeagueBand } from "@aegis/shared/career/CareerLeagueBand";
import { useState } from "react";
import { careerDeckPreference } from "@/career/careerDeckPreference";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { createCareerDeckListing } from "@/career/createCareerDeckListing";
import { CareerDeckControl } from "@/career/decks/CareerDeckControl";
import { CareerDeckMenu } from "@/career/decks/CareerDeckMenu";
import { getCareerAceCardId } from "@/career/decks/getCareerAceCardId";
import { getCareerDeckProblemText } from "@/career/getCareerDeckProblemText";
import type { CareerLeagueGame } from "@/career/league/CareerLeagueGame";
import { CareerLeagueRank } from "@/career/league/CareerLeagueRank";
import { CareerButton } from "@/career/shell/CareerButton";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";

const SCOPE = CareerScope.LEAGUE.value;

type Props = {
  league: CareerLeague;
  journeyDecks: readonly CareerDeck[];
  onNavigate: (route: CareerRoute) => void;
  onPlay: (game: CareerLeagueGame) => void;
};

export function CareerLeagueMain({ league, journeyDecks, onNavigate, onPlay }: Props) {
  const { t } = useTranslation();
  const getCardName = useTranslatedCardName();
  const [preferredId, setPreferredId] = useState(() => careerDeckPreference.read(SCOPE));
  const [isChoosing, setIsChoosing] = useState(false);
  const { cards = {}, decks = [] } = league.entry?.collection ?? {};
  const templates = isChoosing ? listJourneyDecksForLeague({ journey: journeyDecks, ranked: decks }) : [];
  const copies = templates.map((deck) => ({ ...deck, ...getCareerDeckOwnership({ deck, owned: cards }) }));
  const deck = decks.find(({ id }) => id === preferredId) ?? decks[0];
  const band = CareerLeagueBand.STANDARD.value;
  const problem = deck && getCareerDeckProblemText({ deck, owned: cards, format: band, t, getCardName });
  const openDecks = (id?: string) => onNavigate({ section: CareerSection.LEAGUE_DECKS.value, id });

  function handleChangeDeck() {
    if (deck) {
      setIsChoosing(true);
      return;
    }
    openDecks(journeyDecks.length ? undefined : "new");
  }

  function play(isPractice: boolean) {
    if (deck && !problem) {
      onPlay({ deck: createCareerDeckListing({ deck, format: band }), band, isPractice });
    }
  }

  if (!league.entry) {
    return null;
  }
  return (
    <div className="career-window career-league__panel">
      <CareerLeagueRank
        league={league}
        entry={league.entry}
        onManage={() => openDecks()}
        onShow={(id) => onNavigate({ section: CareerSection.LEAGUE.value, id })}
      />
      <div className="career-league__play">
        <CareerDeckControl
          name={deck?.name ?? t("career.decks.new")}
          cardId={deck && getCareerAceCardId({ cardIds: deck.mainDeck })}
          problem={problem}
          onChange={handleChangeDeck}
        />
        <CareerButton isMain disabled={!deck || problem !== undefined} onClick={() => play(false)}>
          {t("career.league.find")}
        </CareerButton>
        <CareerButton disabled={!deck || problem !== undefined} onClick={() => play(true)}>
          {t("career.league.practice")}
        </CareerButton>
      </div>
      {isChoosing && deck ? (
        <CareerDeckMenu
          groups={[
            { title: t("career.deck.own"), entries: decks },
            { title: t("career.league.copyJourney"), entries: copies },
          ]}
          value={deck.id}
          onChoose={(deckId) => {
            if (copies.some(({ id }) => id === deckId)) {
              openDecks(deckId);
              return;
            }
            careerDeckPreference.save({ scope: SCOPE, deckId });
            setPreferredId(deckId);
            setIsChoosing(false);
          }}
          onEdit={() => openDecks(deck.id)}
          onManage={() => openDecks()}
          onClose={() => setIsChoosing(false)}
        />
      ) : null}
    </div>
  );
}
