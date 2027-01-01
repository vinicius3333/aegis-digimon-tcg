import { expect, it } from "vitest";
import { getRankedTier } from "#shared/ranked/getRankedTier";

const TIERS = ["bronze", "silver", "gold", "platinum", "diamond"];

it.each([
  { seasonId: 1, minimums: [0, 1000, 1200, 1400, 1600] },
  { seasonId: 2, minimums: [0, 1000, 1100, 1200, 1350] },
  { seasonId: 3, minimums: [0, 1000, 1100, 1200, 1350] },
])("applies the tier cuts of season $seasonId", ({ seasonId, minimums }) => {
  expect(minimums.map((rating) => getRankedTier({ rating, seasonId }))).toEqual(TIERS);
  expect(minimums.slice(1).map((minimum) => getRankedTier({ rating: minimum - 1, seasonId }))).toEqual(
    TIERS.slice(0, -1),
  );
});
