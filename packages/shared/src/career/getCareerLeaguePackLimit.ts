import { careerEconomy } from "#shared/career/careerEconomy";

type Params = { week: number };

export function getCareerLeaguePackLimit({ week }: Params): number {
  return careerEconomy.leagueStartingPacks + (week - 1) * careerEconomy.leagueWeeklyPacks;
}
