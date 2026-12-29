import { careerBackDimension } from "@aegis/shared/career/careerBackDimension";
import type { CareerRegion } from "@aegis/shared/career/CareerRegion";
import { backDimension } from "@/career/journey/backDimension";
import { journeyAreas } from "@/career/journey/journeyAreas";

export function findJourneyArea(regionId: string | undefined): CareerRegion | undefined {
  return careerBackDimension.some(({ id }) => id === regionId)
    ? backDimension
    : journeyAreas.find(({ id }) => id === regionId);
}
