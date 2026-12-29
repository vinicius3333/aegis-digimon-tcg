import type { CareerCounts } from "#shared/career/CareerContracts";
import { getCareerBaseCardId } from "#shared/career/getCareerBaseCardId";

type Params = { printings: CareerCounts; printingIds: readonly string[] };

export function getCareerDismantleSnapshot({ printings, printingIds }: Params): CareerCounts {
  const selected = new Set(printingIds.map(getCareerBaseCardId));
  return Object.fromEntries(Object.entries(printings).filter(([id]) => selected.has(getCareerBaseCardId(id))));
}
