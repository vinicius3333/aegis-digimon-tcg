import type { CareerCardFilter } from "@/career/cards/CareerCardFilter";

export type CareerCardFilters = {
  set: string;
  color: string;
  show: CareerCardFilter;
  query: string;
  rarity?: string;
  onlyNew?: boolean;
};
