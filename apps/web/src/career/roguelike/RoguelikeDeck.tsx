import type { CareerCollection, CareerDeck } from "@aegis/shared/career/CareerContracts";
import { useState } from "react";
import { careerOpenFormat } from "@/career/careerOpenFormat";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { CareerDeckControl } from "@/career/decks/CareerDeckControl";
import { CareerDeckMenu } from "@/career/decks/CareerDeckMenu";
import { getCareerAceCardId } from "@/career/decks/getCareerAceCardId";
import { getCareerDeckProblemText } from "@/career/getCareerDeckProblemText";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";

const NEW_DECK_ID = "new";

type Props = {
  collection: CareerCollection;
  deck: CareerDeck | undefined;
  onChoose: (deckId: string) => void;
  onNavigate: (route: CareerRoute) => void;
};

export function RoguelikeDeck({ collection, deck, onChoose, onNavigate }: Props) {
  const { t } = useTranslation();
  const getCardName = useTranslatedCardName();
  const [isChoosing, setIsChoosing] = useState(false);
  const decks = collection.decks.map((entry) => ({
    ...entry,
    problem: getCareerDeckProblemText({
      deck: entry,
      owned: collection.cards,
      format: careerOpenFormat,
      t,
      getCardName,
    }),
  }));
  const shown = decks.find(({ id }) => id === deck?.id) ?? decks[0];

  function openEditor(id: string) {
    onNavigate({ section: CareerSection.ROGUELIKE_DECKS.value, id });
  }

  return (
    <>
      <CareerDeckControl
        name={shown?.name ?? t("common.none")}
        cardId={shown && getCareerAceCardId({ cardIds: shown.mainDeck })}
        problem={shown?.problem}
        onChange={() => setIsChoosing(true)}
      />
      {isChoosing ? (
        <CareerDeckMenu
          groups={[{ title: t("career.deck.own"), entries: decks }]}
          value={deck?.id ?? ""}
          onChoose={(id) => {
            if (decks.some((entry) => entry.id === id && entry.problem)) {
              openEditor(id);
              return;
            }
            onChoose(id);
            setIsChoosing(false);
          }}
          onEdit={shown && (() => openEditor(shown.id))}
          onCreate={() => openEditor(NEW_DECK_ID)}
          onClose={() => setIsChoosing(false)}
        />
      ) : null}
    </>
  );
}
