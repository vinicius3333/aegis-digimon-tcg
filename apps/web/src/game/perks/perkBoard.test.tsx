import { GameState, PlayerState } from "@aegis/shared";
import { ActivePerk } from "@aegis/shared/schema/ActivePerk";
import { PerkMatchState } from "@aegis/shared/schema/PerkMatchState";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GameScreen } from "@/game/GameScreen";
import { I18nProvider } from "@/i18n/I18nProvider";
import type { UseRoomResult } from "@/net/useRoom";

const connection = vi.hoisted(() => ({ current: {} as Partial<UseRoomResult> }));

vi.mock("@/net/useRoom", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/net/useRoom")>()),
  useRoom: () => connection.current,
}));

beforeEach(() => {
  localStorage.setItem("aegis.locale", "en");
  vi.stubGlobal("matchMedia", (query: string) => ({
    media: query,
    matches: false,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function createMatch() {
  const state = new GameState();
  for (const seat of [0, 1] as const) {
    state.players.push(
      new PlayerState().assign({ seat, sessionId: `session-${seat}`, displayName: seat === 0 ? "Tai" : "Ken" }),
    );
  }
  state.turnCount = 3;
  state.perks = new PerkMatchState();
  state.perks.anomaly = "brawl";
  state.perks.active.push(
    new ActivePerk().assign({ perk: "fortress", seat: 0 }),
    new ActivePerk().assign({ perk: "power", seat: 0 }),
    new ActivePerk().assign({ perk: "rescue", seat: 0 }),
    new ActivePerk().assign({ perk: "fortress", seat: 1 }),
  );
  return state;
}

function renderMatch(decision?: UseRoomResult["decision"]) {
  const state = createMatch();
  const room = {
    roomId: "perk-room",
    sessionId: "session-0",
    state,
    connection: { isOpen: true },
    send: () => undefined,
    onMessage: () => () => undefined,
  } as unknown as UseRoomResult["room"];
  const show = (current: UseRoomResult["decision"]) => {
    connection.current = {
      rollbackCount: 0,
      events: [],
      batches: [],
      snapshots: [],
      error: undefined,
      acknowledgeDecision: () => undefined,
      roomCode: "",
      patchVersion: 0,
      seriesSeat: undefined,
      room,
      status: "connected",
      state,
      sessionId: "session-0",
      decision: current,
    };
    return (
      <I18nProvider>
        <GameScreen
          joinOptions={{ displayName: "Tai", deck: { mainDeck: [], eggDeck: [] } }}
          identityColor="Blue"
          startMode="casual"
          onExit={() => undefined}
        />
      </I18nProvider>
    );
  };
  const { rerender } = render(show(decision));
  return { ask: (next: UseRoomResult["decision"]) => rerender(show(next)) };
}

const getPerkButton = (name: string) => screen.getByRole<HTMLButtonElement>("button", { name });

it("puts the perks beside each player and the anomaly on the memory gauge", () => {
  renderMatch();
  expect(getPerkButton("Your perks: Fortress").closest(".game-player-dock")).not.toBeNull();
  expect(getPerkButton("Your perks: Power").closest(".game-player-dock")).not.toBeNull();
  expect(screen.queryByRole("button", { name: "Your perks: Rescue" })).toBeNull();
  expect(getPerkButton("Perks of Ken: Fortress").closest(".game-opponent-bar")).not.toBeNull();
  expect(getPerkButton("Anomaly for both players: Brawl").closest(".game-memory-band")).not.toBeNull();
});

it("opens the pressed perk and moves through every perk of the match", () => {
  renderMatch();
  const symbol = getPerkButton("Your perks: Power");
  symbol.focus();
  fireEvent.click(symbol);
  const getTitle = () => screen.getByRole("dialog").querySelector("h2")?.textContent;
  expect(getTitle()).toBe("Your perks: Power");
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(getTitle()).toBe("Anomaly for both players: Brawl");
  expect(screen.getByText("Works for the whole match")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(getTitle()).toBe("Perks of Ken: Fortress");
  expect(screen.getByText("Main perk")).toBeTruthy();
  expect(screen.queryByText(/force the opponent to attack it instead/)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(getTitle()).toBe("Your perks: Fortress");
  fireEvent.click(screen.getByRole("button", { name: "Previous" }));
  expect(getTitle()).toBe("Perks of Ken: Fortress");
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(symbol);
});

it("closes the perk when the player must answer, and can show it again", () => {
  const { ask } = renderMatch();
  fireEvent.click(getPerkButton("Your perks: Power"));
  ask({ decisionId: "question", seat: 0, kind: "optional", promptText: "Use the effect?" });
  expect(document.querySelector(".perk-details")).toBeNull();
  fireEvent.click(getPerkButton("Your perks: Power"));
  expect(document.querySelector(".perk-details")).not.toBeNull();
  ask(undefined);
  expect(document.querySelector(".perk-details")).toBeNull();
});
