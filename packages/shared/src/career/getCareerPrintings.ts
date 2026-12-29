import type { CareerCollection, CareerCounts } from "#shared/career/CareerContracts";
import { getCareerBaseCardId } from "#shared/career/getCareerBaseCardId";

type Params = Pick<CareerCollection, "cards" | "alternateArts">;

export function getCareerPrintings({ cards, alternateArts }: Params): CareerCounts {
  const printings = { ...cards };
  for (const [artId, count] of Object.entries(alternateArts ?? {})) {
    const cardId = getCareerBaseCardId(artId);
    const regular = (printings[cardId] ?? 0) - count;
    if (regular > 0) {
      printings[cardId] = regular;
    } else {
      delete printings[cardId];
    }
    printings[artId] = count;
  }
  return printings;
}
