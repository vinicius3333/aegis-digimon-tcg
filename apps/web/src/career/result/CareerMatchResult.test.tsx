import type { CareerMatchReward } from "@aegis/shared/career/CareerMatchReward";
import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { CareerResult } from "@/career/result/CareerResult";
import { I18nProvider } from "@/i18n/I18nProvider";

const friendWin: CareerMatchReward = {
  matchId: "match",
  kind: "friend",
  outcome: "win",
  opponentName: "Taichi",
  bits: 3000,
  data: 12000,
  packs: { BT4: 1 },
  isPaid: true,
};

function createProfile(lastMatch: CareerMatchReward | null): CareerProfile {
  return {
    starters: ["agumon"],
    bits: 0,
    data: 0,
    victories: [],
    goals: [],
    collection: { cards: {}, packs: {}, decks: [] },
    missions: [],
    choice: null,
    lastReward: null,
    lastMatch,
    challenges: [],
    arenaWins: 0,
    roguelike: null,
  };
}

function renderMatch(lastMatch: CareerMatchReward | null) {
  const onNavigate = vi.fn<(route: CareerRoute) => void>();
  const onReload = vi.fn<() => Promise<void>>(async () => {});
  const getPage = (match: CareerMatchReward | null) => (
    <I18nProvider>
      <CareerResult
        matchId="match"
        profile={createProfile(match)}
        busy={false}
        onReload={onReload}
        onNavigate={onNavigate}
        onChoosePacks={async () => true}
        onOpenPacks={() => {}}
      />
    </I18nProvider>
  );
  const { rerender } = render(getPage(lastMatch));
  return { onNavigate, onReload, update: (match: CareerMatchReward) => rerender(getPage(match)) };
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("the result of a match against a player", () => {
  it("shows what a win paid, opens the booster and leads back to Friends", () => {
    const { onNavigate } = renderMatch(friendWin);
    const card = within(screen.getByRole("region", { name: "You won!" }));
    expect(card.getByText("Opponent: Taichi")).toBeTruthy();
    expect(card.getByText("3,000 Bits")).toBeTruthy();
    expect(card.getByText("12,000 Data")).toBeTruthy();
    expect(card.getByText("1 booster")).toBeTruthy();
    fireEvent.click(card.getByRole("button", { name: "Open boosters" }));
    expect(onNavigate).toHaveBeenLastCalledWith({ section: CareerSection.BOOSTERS.value });
    fireEvent.click(card.getByRole("button", { name: "Back to Friends" }));
    expect(onNavigate).toHaveBeenLastCalledWith({ section: CareerSection.FRIENDS.value });
  });

  it("says how many of the Bits came from the daily missions", () => {
    renderMatch({ ...friendWin, bits: 3500, missionBits: 500 });
    expect(screen.getByText("3,500 Bits")).toBeTruthy();
    expect(screen.getByText("Daily missions: +500 Bits")).toBeTruthy();
  });

  it("explains a match that paid nothing", () => {
    renderMatch({ ...friendWin, outcome: "loss", bits: 0, data: 0, packs: {}, isPaid: false });
    const card = within(screen.getByRole("region", { name: "You lost" }));
    expect(card.getByText(/^No reward this time.*3 rewarded matches against this player/)).toBeTruthy();
    expect(card.queryByText(/Bits/)).toBeNull();
    expect(card.queryByRole("button", { name: "Open boosters" })).toBeNull();
  });

  it("names a draw against a player who left", () => {
    renderMatch({ ...friendWin, outcome: "draw", opponentName: null, bits: 50, data: 0, packs: {} });
    const card = within(screen.getByRole("region", { name: "Draw" }));
    expect(card.getByText("Opponent: Former player")).toBeTruthy();
  });

  it("waits until the saved match is the one the player just finished", async () => {
    vi.useFakeTimers();
    const { onReload, update } = renderMatch({ ...friendWin, matchId: "earlier" });
    expect(screen.getByRole("status").textContent).toBe("Saving…");
    await act(() => vi.advanceTimersByTimeAsync(1200));
    expect(onReload).toHaveBeenCalledOnce();
    update(friendWin);
    expect(screen.getByRole("heading", { name: "You won!" })).toBeTruthy();
    expect(screen.queryByText("Saving…")).toBeNull();
  });
});
