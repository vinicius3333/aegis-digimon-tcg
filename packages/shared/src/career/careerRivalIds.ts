import { careerAreas } from "#shared/career/careerAreas";

export const careerRivalIds = careerAreas.flatMap(({ foes }) => foes.map(({ id }) => id));
