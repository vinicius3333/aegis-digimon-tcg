import { careerRivalIds } from "@aegis/shared/career/careerRivalIds";
import { expect, it } from "vitest";
import { getResidentLineKey } from "@/career/city/residents/getResidentLineKey";
import { listCityResidents } from "@/career/city/residents/listCityResidents";
import { en } from "@/i18n/en";

const residents = listCityResidents({ victories: careerRivalIds, limit: careerRivalIds.length, turn: 0 });

it.each(residents.map(({ id }) => id))("gives %s a line of its own", (residentId) => {
  const key = getResidentLineKey({ residentId, taps: 0, greets: 3 });
  expect(key).toBe(`career.resident.${residentId}`);
  expect(en[key]).toBeTruthy();
});

it("mixes the own line with the shared ones on repeated taps", () => {
  const keys = [0, 1, 2, 3].map((taps) => getResidentLineKey({ residentId: "agumon", taps, greets: taps }));
  expect(keys).toEqual([
    "career.resident.agumon",
    "career.resident.luck",
    "career.resident.agumon",
    "career.resident.rematch",
  ]);
});
