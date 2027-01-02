const STORAGE_KEY = "aegis.career.featuredCard";

export const careerFeaturedCardPreference = {
  read(): string | undefined {
    try {
      return localStorage.getItem(STORAGE_KEY) ?? undefined;
    } catch {
      return undefined;
    }
  },
  save(cardId: string): void {
    try {
      localStorage.setItem(STORAGE_KEY, cardId);
    } catch {
      return;
    }
  },
};
