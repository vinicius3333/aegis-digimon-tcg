import { useSyncExternalStore } from "react";
import { homeCareerPreference } from "@/home/homeCareerPreference";

export function useHomeCareerShown() {
  return useSyncExternalStore(homeCareerPreference.subscribe, homeCareerPreference.isShown, () => true);
}
