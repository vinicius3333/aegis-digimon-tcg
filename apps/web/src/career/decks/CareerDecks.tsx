import type { CareerCollection, CareerProfile } from "@aegis/shared/career/CareerContracts";
import type { DeckFormat } from "@aegis/shared/deckFormat";
import { useState, type ReactNode, type RefObject } from "react";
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
  id: string | undefined;
  profile: CareerProfile;
  collection: CareerCollection;
  formats: readonly DeckFormat[];
  format: DeckFormat;
  accountDecks: readonly DeckListing[];
  busy: boolean;
  header?: ReactNode;
  run: RunCareerAction;
  leaveGuard: RefObject<CareerLeaveGuard | undefined>;
  onNotice: ShowCareerNotice;
  onNavigate: (route: CareerRoute) => void;
  onLegalSave?: (deckId: string) => void;
};

export function CareerDecks({
  id,
  profile,
  collection,
  formats,
  format,
  accountDecks,
  busy,
  header,
  run,
  leaveGuard,
  onNotice,
  onNavigate,
  onLegalSave,
}: Props) {
  const [createdId, setCreatedId] = useState<string>();
  const [imported, setImported] = useState<CareerImportedDeck>();
  const [isStarting, setIsStarting] = useState(false);
  const section = CareerSection.DECKS.value;
  const image = getCityStillPath({ name: "decks" });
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
        initialFormat={format}
        onPick={openNewDeck}
      />
    );
  }
  if (deck || id === NEW_DECK_ID) {
    return (
      <CareerDeckEditor
        key={id === createdId ? NEW_DECK_ID : id}
        image={image}
        header={header}
        profile={profile}
        collection={collection}
        deck={deck}
        imported={deck ? undefined : imported?.deck}
        formats={formats}
        initialFormat={deck ? format : (imported?.format ?? format)}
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
        onLegalSave={onLegalSave}
        onChooseSource={openSource}
      />
    );
  }
  const preferredId = careerDeckPreference.read();
  const active = collection.decks.find((entry) => entry.id === preferredId) ?? collection.decks[0];
  return (
    <>
      <CareerDeckList
        image={image}
        collection={collection}
        activeDeckId={active?.id}
        format={format}
        onOpen={(deckId) => onNavigate({ section, id: deckId })}
        onCreate={() => setIsStarting(true)}
        onNavigate={onNavigate}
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
