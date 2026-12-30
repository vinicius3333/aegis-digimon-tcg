import { CareerLeagueBand } from "@aegis/shared/career/CareerLeagueBand";
import { expect, it } from "vitest";
import { createCareerDeckListing } from "@/career/createCareerDeckListing";
import { getCareerMatchRoute } from "@/career/getCareerMatchRoute";

it("opens the reward of a finished journey battle and fight prep after leaving one", () => {
  const match = { deckId: "deck", foeId: "palmon" };
  expect(getCareerMatchRoute({ match, matchLogId: "match-1" })).toEqual({ section: "result", id: "match-1" });
  expect(getCareerMatchRoute({ match })).toEqual({ section: "fight", id: "palmon" });
});

const ranked = { deckId: "deck" };
const friendly = { deckId: "deck", isFriendGame: true as const };

it.each([ranked, friendly])(
  "opens the result of a finished match against a player, also after a draw (%#)",
  (match) => {
    const route = { section: "result", id: "match-1" };
    expect(getCareerMatchRoute({ match, matchLogId: "match-1" })).toEqual(route);
    expect(getCareerMatchRoute({ match, matchLogId: "match-1", isDraw: true })).toEqual(route);
  },
);

it("goes back to the page of the match when it ended without a result", () => {
  expect(getCareerMatchRoute({ match: ranked })).toEqual({ section: "league" });
  expect(getCareerMatchRoute({ match: friendly })).toEqual({ section: "friends" });
});

it("goes back to Ranked after a practice match, which pays nothing", () => {
  const leagueGame = {
    band: CareerLeagueBand.STANDARD.value,
    isPractice: true,
    deck: createCareerDeckListing({
      deck: { id: "deck", name: "Blue", mainDeck: ["ST2-03"], eggDeck: ["ST2-01"] },
      format: CareerLeagueBand.STANDARD.value,
    }),
  };
  expect(getCareerMatchRoute({ match: { deckId: "deck", leagueGame }, matchLogId: "match-1" })).toEqual({
    section: "league",
  });
});

it("skips reward polling for a journey draw even when the match has a log ID", () => {
  const match = { deckId: "deck", foeId: "palmon" };
  expect(getCareerMatchRoute({ match, matchLogId: "draw", isDraw: true })).toEqual({ section: "fight", id: "palmon" });
});
