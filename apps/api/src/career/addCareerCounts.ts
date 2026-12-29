import type { CareerCounts } from "@aegis/shared/career/CareerContracts";

type Params = { counts: CareerCounts; added: Readonly<CareerCounts> };

export function addCareerCounts({ counts, added }: Params): CareerCounts {
  const result = { ...counts };
  for (const [id, amount] of Object.entries(added)) {
    const total = (result[id] ?? 0) + amount;
    if (total > 0) {
      result[id] = total;
    } else {
      delete result[id];
    }
  }
  return result;
}
