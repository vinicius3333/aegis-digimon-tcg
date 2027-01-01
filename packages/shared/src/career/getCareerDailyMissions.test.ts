import { describe, expect, it } from "vitest";
import { careerEconomy } from "#shared/career/careerEconomy";
import { CareerMission } from "#shared/career/CareerMission";
import { careerMissionDays } from "#shared/career/careerMissionDays";
import { getCareerDailyMissions } from "#shared/career/getCareerDailyMissions";
import { getCareerDay } from "#shared/career/getCareerDay";

const dayMs = 24 * 60 * 60 * 1000;
const midnight = Date.UTC(2027, 0, 1);

describe("the missions of the day", () => {
  it("stay the same from midnight to midnight UTC and change on the next day", () => {
    const today = getCareerDailyMissions({ now: midnight });
    expect(getCareerDay({ now: midnight }).startsAt).toBe(midnight);
    expect(getCareerDailyMissions({ now: midnight + dayMs - 1 })).toEqual(today);
    expect(getCareerDailyMissions({ now: midnight + dayMs })).not.toEqual(today);
    expect(getCareerDailyMissions({ now: midnight - 1 })).not.toEqual(today);
  });

  it("bring one easy, one medium and one hard mission every day", () => {
    const { easyMissionBits, mediumMissionBits, hardMissionBits } = careerEconomy;
    for (const missions of careerMissionDays) {
      expect(missions.map(({ bits }) => bits)).toEqual([easyMissionBits, mediumMissionBits, hardMissionBits]);
    }
  });

  it("pay at least one booster for a finished day", () => {
    for (const missions of careerMissionDays) {
      expect(missions.reduce((sum, { bits }) => sum + bits, 0)).toBeGreaterThanOrEqual(careerEconomy.boosterPrice);
    }
  });

  it("use the whole pool and never repeat a mission two days in a row", () => {
    const seen = new Set(careerMissionDays.flatMap((missions) => missions.map(({ value }) => value)));
    expect(seen.size).toBe(Object.keys(CareerMission).length);
    for (const [index, missions] of careerMissionDays.entries()) {
      const next = getCareerDailyMissions({ now: midnight + (index + 1) * dayMs });
      const current = getCareerDailyMissions({ now: midnight + index * dayMs });
      expect(missions).toHaveLength(3);
      expect(current.filter((mission) => next.includes(mission))).toEqual([]);
    }
  });
});
