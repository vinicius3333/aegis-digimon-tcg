import { CareerService } from "@aegis/shared/career/CareerService";
import { CareerSection } from "@/career/CareerSection";
import type { TranslationKey } from "@/i18n/translationTypes";

export type CareerServiceEntry = {
  foeId: string;
  labelKey: TranslationKey;
  section: CareerSection;
};

export const careerServices: Record<CareerService, CareerServiceEntry> = {
  [CareerService.MISSIONS.value]: {
    foeId: CareerService.MISSIONS.foeId,
    labelKey: "career.service.missions",
    section: CareerSection.CITY.value,
  },
  [CareerService.ARENA.value]: {
    foeId: CareerService.ARENA.foeId,
    labelKey: "career.service.arena",
    section: CareerSection.JOURNEY.value,
  },
  [CareerService.LAB.value]: {
    foeId: CareerService.LAB.foeId,
    labelKey: "career.service.lab",
    section: CareerSection.LAB.value,
  },
  [CareerService.STARTERS.value]: {
    foeId: CareerService.STARTERS.foeId,
    labelKey: "career.service.starters",
    section: CareerSection.SHOP.value,
  },
};
