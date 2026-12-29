import { expect, it } from "vitest";
import { careerLeagueCalendar } from "#shared/career/careerLeagueCalendar";
import { getCareerLeaguePackLimit } from "#shared/career/getCareerLeaguePackLimit";
import { getCareerLeagueSeason } from "#shared/career/getCareerLeagueSeason";

const { startsAt, weekMs } = careerLeagueCalendar;

it("starts the first season on a Monday and changes seasons after four weeks", () => {
  expect(new Date(startsAt).getUTCDay()).toBe(1);
  expect(getCareerLeagueSeason({ now: startsAt })).toMatchObject({ season: 1, week: 1 });
  expect(getCareerLeagueSeason({ now: startsAt + 4 * weekMs - 1 })).toMatchObject({ season: 1, week: 4 });
  expect(getCareerLeagueSeason({ now: startsAt + 4 * weekMs })).toMatchObject({ season: 2, week: 1 });
});

it("lets a late player collect the boosters of the weeks before", () => {
  expect([1, 2, 3, 4].map((week) => getCareerLeaguePackLimit({ week }))).toEqual([12, 16, 20, 24]);
});
