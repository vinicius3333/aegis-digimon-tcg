import { CareerLeagueBand } from "@aegis/shared/career/CareerLeagueBand";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { createCareerDeckListing } from "@/career/createCareerDeckListing";
import { useCareerMatch } from "@/career/useCareerMatch";
import { saveReconnectSession } from "@/net/reconnectSession";

const journey = { deckId: "deck", foeId: "palmon" };
const band = CareerLeagueBand.STANDARD.value;
const deck = createCareerDeckListing({
  deck: { id: "deck", name: "Blue", mainDeck: ["ST2-03"], eggDeck: ["ST2-01"] },
  format: band,
});
const friendly = { deckId: "deck", isFriendGame: true as const };
const ranked = { deckId: deck.id, leagueGame: { band, isPractice: false, deck } };

function saveSeat() {
  saveReconnectSession({ roomId: "room", slot: "legacy", reconnectionToken: "token", savedAt: Date.now() });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

it("keeps a playable in-memory match when the browser refuses all session storage operations", () => {
  function blocked() {
    throw new DOMException("Storage blocked", "SecurityError");
  }
  vi.stubGlobal("sessionStorage", { getItem: blocked, setItem: blocked, removeItem: blocked });
  const { result } = renderHook(useCareerMatch);
  expect(result.current[0]).toBeUndefined();
  act(() => result.current[1](journey));
  expect(result.current[0]).toEqual(journey);
  act(() => result.current[1](undefined));
  expect(result.current[0]).toBeUndefined();
});

it.each([
  "{",
  "null",
  JSON.stringify({ ...journey, foeId: "unknown" }),
  JSON.stringify({ ...ranked, leagueGame: {} }),
  JSON.stringify({ ...ranked, isFriendGame: true }),
  JSON.stringify({ ...ranked, leagueGame: { ...ranked.leagueGame, deck: { ...deck, mainDeck: [null] } } }),
])("ignores damaged match data without losing the reconnectable seat (%#)", (stored) => {
  saveSeat();
  sessionStorage.setItem("aegis:careerMatch", stored);
  expect(renderHook(useCareerMatch).result.current[0]).toBeUndefined();
  expect(sessionStorage.getItem("aegis:matchSession")).toBeTruthy();
});

it.each([journey, ranked, friendly])("restores only a career match with a reconnectable seat (%#)", (match) => {
  const { result } = renderHook(useCareerMatch);
  act(() => result.current[1](match));
  expect(renderHook(useCareerMatch).result.current[0]).toBeUndefined();
  saveSeat();
  expect(renderHook(useCareerMatch).result.current[0]).toEqual(match);
  act(() => result.current[1](undefined));
  expect(renderHook(useCareerMatch).result.current[0]).toBeUndefined();
});
