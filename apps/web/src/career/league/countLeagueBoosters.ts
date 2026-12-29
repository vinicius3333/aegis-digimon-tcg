import type { CareerLeagueEntry } from "@aegis/shared/career/CareerContracts";

type Params = { entry: CareerLeagueEntry };

export function countLeagueBoosters({ entry }: Params): number {
  return Object.values(entry.collection.packs).reduce((sum, count) => sum + count, entry.packsLeft);
}
