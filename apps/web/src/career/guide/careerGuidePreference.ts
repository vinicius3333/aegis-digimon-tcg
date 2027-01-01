import type { CareerGuideMode } from "@/career/guide/CareerGuideMode";

const STORAGE_KEY = "aegis.career.guide";

function read(): string[] {
  return localStorage.getItem(STORAGE_KEY)?.split(" ") ?? [];
}

export const careerGuidePreference = {
  hasShown(mode: CareerGuideMode): boolean {
    try {
      return read().includes(mode);
    } catch {
      return true;
    }
  },
  markShown(mode: CareerGuideMode): void {
    try {
      localStorage.setItem(STORAGE_KEY, [...new Set([...read(), mode])].join(" "));
    } catch {
      return;
    }
  },
  clear(): void {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      return;
    }
  },
};
