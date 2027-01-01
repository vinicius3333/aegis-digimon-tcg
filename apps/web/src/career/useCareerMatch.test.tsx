import { Perk } from "@aegis/shared/roguelike/Perk";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useCareerMatch } from "@/career/useCareerMatch";
import { saveReconnectSession } from "@/net/reconnectSession";

const journey = { deckId: "deck", foeId: "palmon" };
const daily = { ...journey, dailyAnomaly: Perk.BRAWL.value };
const friendly = { deckId: "deck", isFriendGame: true as const };
const invited = { ...friendly, friendName: "Sora" };
const arena = { deckId: "garurumon", isRoguelike: true as const };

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
  JSON.stringify({ deckId: "deck" }),
  JSON.stringify({ ...friendly, deckId: "" }),
])("ignores damaged match data without losing the reconnectable seat (%#)", (stored) => {
  saveSeat();
  sessionStorage.setItem("aegis:careerMatch", stored);
  expect(renderHook(useCareerMatch).result.current[0]).toBeUndefined();
  expect(sessionStorage.getItem("aegis:matchSession")).toBeTruthy();
});

it.each([journey, daily, friendly, invited, arena])("restores a career match until it is cleared (%#)", (match) => {
  const { result } = renderHook(useCareerMatch);
  act(() => result.current[1](match));
  expect(renderHook(useCareerMatch).result.current[0]).toEqual(match);
  act(() => result.current[1](undefined));
  expect(renderHook(useCareerMatch).result.current[0]).toBeUndefined();
});
