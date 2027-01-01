import { describe, expect, it } from "vitest";
import { getCareerDailyRival } from "#api/career/daily/getCareerDailyRival";

const dayMs = 24 * 60 * 60 * 1000;
const today = 20_000 * dayMs;

const createVictories = (count: number, firstAt = 0) =>
  Array.from({ length: count }, (_, index) => ({ foeId: `rival-${index}`, goalMet: false, firstAt }));

describe("getCareerDailyRival", () => {
  it("waits until the day after the first win", () => {
    const victories = createVictories(1, today + 5);
    expect(getCareerDailyRival({ victories, now: today + 10 })).toBeUndefined();
    expect(getCareerDailyRival({ victories, now: today + dayMs })?.foeId).toBe("rival-0");
  });

  it("keeps the same rival for the whole day, even after a new win", () => {
    const victories = createVictories(7);
    const morning = getCareerDailyRival({ victories, now: today });
    const grown = [...victories, { foeId: "new", goalMet: false, firstAt: today + 1 }];
    expect(getCareerDailyRival({ victories: grown, now: today + dayMs - 1 })).toEqual(morning);
  });

  it.each([1, 6, 42])("visits all of %i rivals and brings each one back with another rule", (count) => {
    const victories = createVictories(count);
    const readDays = (from: number) =>
      Array.from({ length: count }, (_, day) => getCareerDailyRival({ victories, now: today + (from + day) * dayMs })!);
    const first = readDays(0);
    expect(new Set(first.map(({ foeId }) => foeId)).size).toBe(count);
    const second = readDays(count);
    expect(second.map(({ foeId }) => foeId)).toEqual(first.map(({ foeId }) => foeId));
    expect(second.every(({ anomaly }, day) => anomaly !== first[day]!.anomaly)).toBe(true);
  });
});
