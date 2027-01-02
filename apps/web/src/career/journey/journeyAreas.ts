import type { CareerRegion } from "@aegis/shared/career/CareerRegion";
import { careerRegions } from "@aegis/shared/career/careerRegions";
import { backDimension } from "@/career/journey/backDimension";

export const journeyAreas: readonly CareerRegion[] = [...careerRegions, backDimension];
