import { CareerStarter } from "@aegis/shared/career/CareerStarter";

export const careerStarterKeyCards: Readonly<Record<CareerStarter, readonly string[]>> = {
  [CareerStarter.AGUMON.value]: ["ST1-07", "ST1-09", "ST1-11"],
  [CareerStarter.GABUMON.value]: ["ST2-06", "ST2-08", "ST2-11"],
  [CareerStarter.PATAMON.value]: ["ST3-05", "ST3-08", "ST3-11"],
};
