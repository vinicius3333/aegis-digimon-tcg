import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { CareerGuideMode } from "@/career/guide/CareerGuideMode";
import { careerGuidePreference } from "@/career/guide/careerGuidePreference";

type Params = { route: CareerRoute; profile: Pick<CareerProfile, "victories" | "roguelike"> };

export function findDueCareerGuide({ route: { section, id }, profile }: Params): CareerGuideMode | undefined {
  const isNewInCity = section === CareerSection.CITY.value && profile.victories.length === 0;
  const isNewInArena = section === CareerSection.ROGUELIKE.value && !id && !profile.roguelike;
  if (isNewInCity && !careerGuidePreference.hasShown(CareerGuideMode.TOUR.value)) {
    return CareerGuideMode.TOUR.value;
  }
  if (isNewInArena && !careerGuidePreference.hasShown(CareerGuideMode.ARENA_INTRO.value)) {
    return CareerGuideMode.ARENA_INTRO.value;
  }
  return undefined;
}
