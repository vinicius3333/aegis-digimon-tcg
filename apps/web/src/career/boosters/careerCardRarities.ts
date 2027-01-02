import { CareerCardCost } from "@aegis/shared/career/CareerCardCost";

export const careerCardRarities = Object.values(CareerCardCost).map(({ value }) => value);
