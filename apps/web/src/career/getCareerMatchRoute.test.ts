import { expect, it } from "vitest";
import { getCareerMatchRoute } from "@/career/getCareerMatchRoute";

it("opens the reward of a finished journey battle and fight prep after leaving one", () => {
  const match = { deckId: "deck", foeId: "palmon" };
  expect(getCareerMatchRoute({ match, matchLogId: "match-1" })).toEqual({ section: "result", id: "match-1" });
  expect(getCareerMatchRoute({ match })).toEqual({ section: "fight", id: "palmon" });
});

it("returns to the league after a league match", () => {
  expect(getCareerMatchRoute({ match: { deckId: "deck" }, matchLogId: "match-1" })).toEqual({ section: "league" });
});

it("skips reward polling for a draw even when the match has a log ID", () => {
  const result = { isDraw: true, matchLogId: "draw" };
  expect(getCareerMatchRoute({ match: { deckId: "deck", foeId: "palmon" }, ...result })).toEqual({
    section: "fight",
    id: "palmon",
  });
  expect(getCareerMatchRoute({ match: { deckId: "deck" }, ...result })).toEqual({ section: "league" });
});
