import type { CardDefinition } from "@aegis/shared/cards/types";
import type { CareerCardFilters } from "@/career/cards/CareerCardFilters";

export type CareerCardFilterProps = {
  filters: CareerCardFilters;
  sets: readonly string[];
  rarities?: readonly string[];
  isOpening?: boolean;
  onlyOwned?: boolean;
  counted: readonly CardDefinition[];
  onChange: (patch: Partial<CareerCardFilters>) => void;
};
