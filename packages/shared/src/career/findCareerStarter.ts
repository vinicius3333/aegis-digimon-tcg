import { CareerStarter, type CareerStarterEntry } from "#shared/career/CareerStarter";

export function findCareerStarter(value: unknown): CareerStarterEntry | undefined {
  return Object.values(CareerStarter).find((starter) => starter.value === value);
}
