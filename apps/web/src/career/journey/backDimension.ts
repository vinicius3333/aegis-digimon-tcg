import type { CareerRegion } from "@aegis/shared/career/CareerRegion";
import { careerBackDimension } from "@aegis/shared/career/careerBackDimension";

export const backDimension: CareerRegion = {
  ...careerBackDimension[0]!,
  id: "back-dimension",
  opens: careerBackDimension.flatMap(({ opens }) => opens),
  foes: careerBackDimension.flatMap(({ foes }) => foes),
};
