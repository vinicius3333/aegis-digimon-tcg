import type { CareerDeck } from "@aegis/shared/career/CareerContracts";

export function getCareerDeckCards({ mainDeck, eggDeck }: Pick<CareerDeck, "mainDeck" | "eggDeck">): string[] {
  return [...mainDeck, ...eggDeck];
}
