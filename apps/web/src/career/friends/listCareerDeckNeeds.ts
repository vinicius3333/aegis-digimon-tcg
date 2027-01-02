import type { CareerCollection } from "@aegis/shared/career/CareerContracts";
import { getCareerReservedCopies } from "@aegis/shared/career/getCareerReservedCopies";
import { formatCopyLimit } from "@aegis/shared/deckFormat";
import { careerOpenFormat } from "@/career/careerOpenFormat";

type Params = { collection: CareerCollection };

export function listCareerDeckNeeds({ collection }: Params): ReadonlySet<string> {
  const { cards, decks } = collection;
  const used = Object.keys(getCareerReservedCopies(decks));
  return new Set(used.filter((cardId) => (cards[cardId] ?? 0) < formatCopyLimit(cardId, careerOpenFormat)));
}
