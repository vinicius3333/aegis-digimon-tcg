import { Perk } from "@aegis/shared/roguelike/Perk";
import { expect, it } from "vitest";
import { getCareerMatchRoute } from "@/career/getCareerMatchRoute";

it("opens the reward of a finished journey battle and fight prep after leaving one", () => {
  const match = { deckId: "deck", foeId: "palmon" };
  expect(getCareerMatchRoute({ match, matchLogId: "match-1" })).toEqual({ section: "result", id: "match-1" });
  expect(getCareerMatchRoute({ match })).toEqual({ section: "fight", id: "palmon" });
});

it("goes back to the rival of the day after leaving that fight", () => {
  const match = { deckId: "deck", foeId: "palmon", dailyAnomaly: Perk.BRAWL.value };
  expect(getCareerMatchRoute({ match })).toEqual({ section: "fight", id: "daily" });
});

const friendly = { deckId: "deck", isFriendGame: true };

it("opens the result of a finished friend match, also after a draw", () => {
  const route = { section: "result", id: "match-1" };
  expect(getCareerMatchRoute({ match: friendly, matchLogId: "match-1" })).toEqual(route);
  expect(getCareerMatchRoute({ match: friendly, matchLogId: "match-1", isDraw: true })).toEqual(route);
});

it("goes back to the friends page when a friend match ended without a result", () => {
  expect(getCareerMatchRoute({ match: friendly })).toEqual({ section: "friends" });
});

it("goes back to the Arena after a run match, with the result only when someone won", () => {
  const match = { deckId: "garurumon", isRoguelike: true };
  expect(getCareerMatchRoute({ match, matchLogId: "match-1" })).toEqual({ section: "roguelike", id: "match-1" });
  expect(getCareerMatchRoute({ match, matchLogId: "match-1", isDraw: true })).toEqual({ section: "roguelike" });
  expect(getCareerMatchRoute({ match })).toEqual({ section: "roguelike" });
});

it("skips reward polling for a journey draw even when the match has a log ID", () => {
  const match = { deckId: "deck", foeId: "palmon" };
  expect(getCareerMatchRoute({ match, matchLogId: "draw", isDraw: true })).toEqual({ section: "fight", id: "palmon" });
});
