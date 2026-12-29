import { HomeCareerItem } from "@/home/HomeCareerItem";

export type HomeCareerCardChoices = { items: HomeCareerItem[]; cardId?: string };

const storageKey = "aegis.home-career.card";
const allItems = Object.values(HomeCareerItem);

function getDefaults(): HomeCareerCardChoices {
  return { items: allItems.filter(({ isDefault }) => isDefault).map(({ value }) => value) };
}

export const homeCareerCardPreference = {
  read(): HomeCareerCardChoices {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null") as Partial<HomeCareerCardChoices> | null;
      const { items, cardId } = saved ?? {};
      if (!Array.isArray(items)) {
        return getDefaults();
      }
      return {
        items: allItems.map(({ value }) => value).filter((value) => items.includes(value)),
        cardId: typeof cardId === "string" ? cardId : undefined,
      };
    } catch {
      return getDefaults();
    }
  },
  save(choices: HomeCareerCardChoices): void {
    try {
      localStorage.setItem(storageKey, JSON.stringify(choices));
    } catch {
      return;
    }
  },
};
