import { CareerScope } from "@aegis/shared/career/CareerScope";

type Params = { scope: CareerScope; season: number };

export function getCareerScopeKey({ scope, season }: Params): string {
  return scope === CareerScope.LEAGUE.value ? `${scope}:${season}` : scope;
}
