import { careerLeagueCalendar } from "#shared/career/careerLeagueCalendar";

type Params = { now: number };

type Result = { season: number; week: number; startsAt: number; endsAt: number };

export function getCareerLeagueSeason({ now }: Params): Result {
  const { startsAt, weekMs, weeks } = careerLeagueCalendar;
  const seasonMs = weekMs * weeks;
  const season = Math.max(1, Math.floor((now - startsAt) / seasonMs) + 1);
  const seasonStart = startsAt + (season - 1) * seasonMs;
  const week = Math.min(weeks, Math.max(1, Math.floor((now - seasonStart) / weekMs) + 1));
  return { season, week, startsAt: seasonStart, endsAt: seasonStart + seasonMs };
}
