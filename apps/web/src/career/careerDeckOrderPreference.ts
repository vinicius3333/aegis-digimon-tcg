import { CareerDeckOrder } from "@/career/decks/CareerDeckOrder";

const STORAGE_KEY = "aegis.career.deckOrder";

function readStored(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export const careerDeckOrderPreference = {
  read(): CareerDeckOrder {
    const stored = readStored();
    return (Object.values(CareerDeckOrder).find(({ value }) => value === stored) ?? CareerDeckOrder.NEWEST).value;
  },
  save(order: CareerDeckOrder): void {
    try {
      localStorage.setItem(STORAGE_KEY, order);
    } catch {
      return;
    }
  },
};
