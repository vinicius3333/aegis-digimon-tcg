const STORAGE_KEY = "aegis.career.deck.journey";

export const careerDeckPreference = {
  read(): string | undefined {
    try {
      return localStorage.getItem(STORAGE_KEY) ?? undefined;
    } catch {
      return undefined;
    }
  },
  save(deckId: string): void {
    try {
      localStorage.setItem(STORAGE_KEY, deckId);
    } catch {
      return;
    }
  },
};
