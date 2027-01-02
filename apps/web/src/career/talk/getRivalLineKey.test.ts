import { careerAreas } from "@aegis/shared/career/careerAreas";
import { describe, expect, it } from "vitest";
import { getRivalLineKey } from "@/career/talk/getRivalLineKey";
import { RivalMoment } from "@/career/talk/RivalMoment";
import { en } from "@/i18n/en";

describe("getRivalLineKey", () => {
  it.each(careerAreas.flatMap((region) => region.foes).map(({ id }) => id))("has every line of %s", (foeId) => {
    for (const { value } of Object.values(RivalMoment)) {
      expect(en[getRivalLineKey({ foeId, moment: value })]).toBeTruthy();
    }
  });
});
