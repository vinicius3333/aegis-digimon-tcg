import { careerBackDimension } from "#shared/career/careerBackDimension";
import type { CareerRegion } from "#shared/career/CareerRegion";
import { careerRegions } from "#shared/career/careerRegions";

export const careerAreas: readonly CareerRegion[] = [...careerRegions, ...careerBackDimension];
