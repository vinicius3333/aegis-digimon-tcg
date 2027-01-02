import { CareerStarter, type CareerStarterEntry } from "@aegis/shared/career/CareerStarter";
import { findCareerStarter } from "@aegis/shared/career/findCareerStarter";

export function findCareerGuideStarters(value: string | undefined): [CareerStarterEntry, CareerStarterEntry] {
  const own = findCareerStarter(value) ?? CareerStarter.AGUMON;
  const other = own.value === CareerStarter.GABUMON.value ? CareerStarter.AGUMON : CareerStarter.GABUMON;
  return [own, other];
}
