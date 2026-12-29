import { CareerDeckSource } from "@/career/decks/CareerDeckSource";

export function findCareerDeckSource(id: string | undefined) {
  return Object.values(CareerDeckSource).find((source) => source.value === id);
}
