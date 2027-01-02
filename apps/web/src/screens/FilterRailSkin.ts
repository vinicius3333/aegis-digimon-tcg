import type { ComponentType, ReactNode } from "react";
import type { FilterSelectProps } from "@/screens/FilterSelectProps";

export type FilterRailSkin = {
  closeIcon: ReactNode;
  searchHint: string;
  textOnlyIcon: ReactNode;
  format: ReactNode;
  Select: ComponentType<FilterSelectProps>;
};
