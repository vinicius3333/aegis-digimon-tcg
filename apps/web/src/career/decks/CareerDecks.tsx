import { listJourneyDecksForLeague } from "@/career/league/listJourneyDecksForLeague";
import { createCareerDeckListing } from "@/career/createCareerDeckListing";
import type { CareerCollection, CareerDeck, CareerProfile } from "@aegis/shared/career/CareerContracts";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import type { DeckFormat } from "@aegis/shared/deckFormat";
import { useState, type RefObject } from "react";
import { careerDeckPreference } from "@/career/careerDeckPreference";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";
import { CareerDeckEditor } from "@/career/decks/CareerDeckEditor";
import { CareerDeckList } from "@/career/decks/CareerDeckList";
import type { CareerDeckSource } from "@/career/decks/CareerDeckSource";
import { CareerDeckSourcePage } from "@/career/decks/CareerDeckSourcePage";
import { CareerDeckStartMenu } from "@/career/decks/CareerDeckStartMenu";
import type { CareerImportedDeck } from "@/career/decks/CareerImportedDeck";
import { findCareerDeckSource } from "@/career/decks/findCareerDeckSource";
import type { CareerLeaveGuard } from "@/career/shell/CareerLeaveGuard";
import type { ShowCareerNotice } from "@/career/shell/ShowCareerNotice";
import type { RunCareerAction } from "@/career/useCareer";
import type { DeckListing } from "@/game/decks";
import "@/career/decks/decks.css";

const NEW_DECK_ID = "new";

type Props = {
  scope: CareerScope;
  season?: number;
  id: string | undefined;
  profile?: CareerProfile;
  journeyDecks?: readonly CareerDeck[];
  collection: CareerCollection;
  formats: readonly DeckFormat[];
  getFormat: (deck?: CareerDeck) => DeckFormat;
  accountDecks: readonly DeckListing[];
  busy: boolean;
  run: RunCareerAction;
  leaveGuard: RefObject<CareerLeaveGuard | undefined>;
  onNotice: ShowCareerNotice;
  onNavigate: (route: CareerRoute) => void;
};

export function CareerDecks({
  scope,
  season,
  id,
  profile,
  journeyDecks = [],
  collection,
  formats,
  getFormat,
  accountDecks,
  busy,
  run,
  leaveGuard,
  onNotice,
  onNavigate,
}: Props) {
  const [createdId, setCreatedId] = useState<string>();
  const [imported, setImported] = useState<CareerImportedDeck>();
  const [isStarting, setIsStarting] = useState(false);
  const isLeague = scope === CareerScope.LEAGUE.value;
  const section = isLeague ? CareerSection.LEAGUE_DECKS.value : CareerSection.DECKS.value;
  const image = getCityStillPath({ name: isLeague ? "ranked" : "decks" });
  const deck = collection.decks.find((entry) => entry.id === id);
  const source = findCareerDeckSource(id);

  function openNewDeck(picked?: CareerImportedDeck) {
    setImported(picked);
    onNavigate({ section, id: NEW_DECK_ID });
  }

  function openSource(chosen: CareerDeckSource) {
    onNavigate({ section, id: chosen });
  }

  if (source) {
    return (
      <CareerDeckSourcePage
        key={source.value}
        image={image}
        source={source}
        accountDecks={accountDecks}
        owned={collection.cards}
        formats={formats}
        initialFormat={getFormat()}
        onPick={openNewDeck}
      />
    );
  }
  const original = isLeague && id ? journeyDecks.find((entry) => entry.id === id) : undefined;
  if (deck || original || id === NEW_DECK_ID) {
    const format = getFormat(deck ?? original);
    const draft = original ? { deck: createCareerDeckListing({ deck: original, format }), format } : imported;
    return (
      <CareerDeckEditor
        key={id === createdId ? NEW_DECK_ID : id}
        image={image}
        scope={scope}
        season={season}
        profile={profile}
        collection={collection}
        deck={deck}
        imported={deck ? undefined : draft?.deck}
        formats={formats}
        initialFormat={deck ? format : (draft?.format ?? format)}
        busy={busy}
        run={run}
        leaveGuard={leaveGuard}
        onNotice={onNotice}
        onBack={() => onNavigate({ section })}
        onCreated={(deckId) => {
          setCreatedId(deckId);
          setImported(undefined);
          onNavigate({ section, id: deckId });
        }}
        onChooseSource={openSource}
      />
    );
  }
  const preferredId = careerDeckPreference.read(scope);
  const active = collection.decks.find((entry) => entry.id === preferredId) ?? collection.decks[0];
  return (
    <>
      <CareerDeckList
        image={image}
        collection={collection}
        activeDeckId={active?.id}
        journeyDecks={listJourneyDecksForLeague({ journey: journeyDecks, ranked: collection.decks })}
        getFormat={getFormat}
        onOpen={(deckId) => onNavigate({ section, id: deckId })}
        onCreate={() => setIsStarting(true)}
        onNavigate={isLeague ? undefined : onNavigate}
      />
      {isStarting ? (
        <CareerDeckStartMenu
          onEmpty={() => {
            setIsStarting(false);
            openNewDeck();
          }}
          onChoose={(chosen) => {
            setIsStarting(false);
            openSource(chosen);
          }}
          onClose={() => setIsStarting(false)}
        />
      ) : null}
    </>
  );
}
