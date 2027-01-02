import type { CareerCollection } from "@aegis/shared/career/CareerContracts";
import { listCareerHeaps } from "@/career/lab/listCareerHeaps";

export function getCareerSpareData({ cards, decks, alternateArts }: CareerCollection): number {
  return listCareerHeaps({ owned: cards, decks, alternateArts }).find(({ color }) => !color)?.value ?? 0;
}
