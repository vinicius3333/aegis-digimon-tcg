import { CareerService } from "#shared/career/CareerService";

type Params = { service: CareerService; victories: readonly string[] };

export function isCareerServiceOpen({ service, victories }: Params): boolean {
  const entry = Object.values(CareerService).find((candidate) => candidate.value === service);
  return entry !== undefined && victories.includes(entry.foeId);
}
