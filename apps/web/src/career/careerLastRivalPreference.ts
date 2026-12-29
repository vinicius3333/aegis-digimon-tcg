const STORAGE_KEY = "aegis.career.lastRival";

export const careerLastRivalPreference = {
  read(): string | undefined {
    try {
      return localStorage.getItem(STORAGE_KEY) ?? undefined;
    } catch {
      return undefined;
    }
  },
  save(foeId: string): void {
    try {
      localStorage.setItem(STORAGE_KEY, foeId);
    } catch {
      return;
    }
  },
};
