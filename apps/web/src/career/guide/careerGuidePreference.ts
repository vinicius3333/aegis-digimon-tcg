import type { CareerGuideTopic } from "@/career/guide/CareerGuideTopic";

const STORAGE_KEY = "aegis.career.guide";

function read(): string[] {
  return localStorage.getItem(STORAGE_KEY)?.split(" ") ?? [];
}

export const careerGuidePreference = {
  hasShown(topic: CareerGuideTopic): boolean {
    try {
      return read().includes(topic);
    } catch {
      return true;
    }
  },
  markShown(topic: CareerGuideTopic): void {
    try {
      localStorage.setItem(STORAGE_KEY, [...new Set([...read(), topic])].join(" "));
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
