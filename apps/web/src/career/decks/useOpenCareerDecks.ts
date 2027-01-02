import type { CareerCollection } from "@aegis/shared/career/CareerContracts";
import { getCareerDeckProblem } from "@aegis/shared/career/getCareerDeckProblem";
import { useState } from "react";
import { careerDeckPreference } from "@/career/careerDeckPreference";
import { careerOpenFormat } from "@/career/careerOpenFormat";

type Params = { collection: CareerCollection };

export function useOpenCareerDecks({ collection }: Params) {
  const [preferredId, setPreferredId] = useState(careerDeckPreference.read);
  const decks = collection.decks.filter(
    (deck) => !getCareerDeckProblem({ deck, owned: collection.cards, format: careerOpenFormat }),
  );

  function chooseDeck(id: string) {
    careerDeckPreference.save(id);
    setPreferredId(id);
  }

  return { decks, deck: decks.find(({ id }) => id === preferredId) ?? decks[0], chooseDeck };
}
