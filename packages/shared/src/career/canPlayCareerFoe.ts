import { CareerFoeAccess } from "#shared/career/CareerFoeAccess";

export function canPlayCareerFoe(access: CareerFoeAccess): boolean {
  return Object.values(CareerFoeAccess).some((entry) => entry.value === access && entry.canPlay);
}
