import { careerRivalIds } from "@aegis/shared/career/careerRivalIds";
import { expect, it, vi } from "vitest";
import { backDimension } from "@/career/journey/backDimension";
import { getCareerRegionStatusText } from "@/career/journey/getCareerRegionStatusText";

it("only announces the final set in the shop after every distinct Journey victory", () => {
  vi.useFakeTimers();
  try {
    vi.setSystemTime(new Date("2026-10-10"));
    const status = (victories: string[]) =>
      getCareerRegionStatusText({
        region: backDimension,
        locale: "en",
        victories,
        t: (_, params) => String(params?.sets),
      });
    const incomplete = status(careerRivalIds.filter((id) => id !== "etemon"));
    expect(incomplete).toContain("BT26");
    expect(incomplete).not.toContain("EX13");
    expect(status(careerRivalIds)).toContain("EX13");
  } finally {
    vi.useRealTimers();
  }
});
