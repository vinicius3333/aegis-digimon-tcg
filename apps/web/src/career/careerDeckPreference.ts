import type { CareerScope } from "@aegis/shared/career/CareerScope";

type SaveParams = { scope: CareerScope; deckId: string };

const STORAGE_KEY = "aegis.career.deck";

export const careerDeckPreference = {
  read(scope: CareerScope): string | undefined {
    try {
      return localStorage.getItem(`${STORAGE_KEY}.${scope}`) ?? undefined;
    } catch {
      return undefined;
    }
  },
  save({ scope, deckId }: SaveParams): void {
    try {
      localStorage.setItem(`${STORAGE_KEY}.${scope}`, deckId);
    } catch {
      return;
    }
  },
};
