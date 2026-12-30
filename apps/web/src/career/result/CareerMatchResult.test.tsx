import type { CareerMatchReward } from "@aegis/shared/career/CareerMatchReward";
import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { CareerResult } from "@/career/result/CareerResult";
import { I18nProvider } from "@/i18n/I18nProvider";

const rankedWin: CareerMatchReward = {
  matchId: "match",
  kind: "ranked",
  outcome: "win",
  opponentName: "Taichi",
  bits: 3000,
  packs: { BT4: 1 },
  ratingChange: 16,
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
    mergedSeason: null,
    lastReward: null,
    lastMatch,
    challenges: [],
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
        onChooseCard={() => {}}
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
  it("shows what a Ranked win paid and opens the booster", () => {
    const { onNavigate } = renderMatch(rankedWin);
    const card = within(screen.getByRole("region", { name: "You won!" }));
    expect(card.getByText("Opponent: Taichi")).toBeTruthy();
    expect(card.getByText("3,000 Bits")).toBeTruthy();
    expect(card.getByText("1 booster")).toBeTruthy();
    expect(card.getByText("+16").parentElement!.textContent).toBe("+16 Points");
    fireEvent.click(card.getByRole("button", { name: "Open boosters" }));
    expect(onNavigate).toHaveBeenLastCalledWith({ section: CareerSection.BOOSTERS.value });
    fireEvent.click(card.getByRole("button", { name: "Back to Ranked" }));
    expect(onNavigate).toHaveBeenLastCalledWith({ section: CareerSection.LEAGUE.value });
  });

  it("explains a match that paid nothing, and still shows the lost points", () => {
    renderMatch({ ...rankedWin, outcome: "loss", bits: 0, packs: {}, ratingChange: -16, isPaid: false });
    const card = within(screen.getByRole("region", { name: "You lost" }));
    expect(card.getByText(/^No reward this time.*3 rewarded matches against this player/)).toBeTruthy();
    expect(card.getByText("-16")).toBeTruthy();
    expect(card.queryByText(/Bits/)).toBeNull();
    expect(card.queryByRole("button", { name: "Open boosters" })).toBeNull();
  });

  it("leaves the points out of a friend match and leads back to Friends", () => {
    const { onNavigate } = renderMatch({
      ...rankedWin,
      kind: "friend",
      outcome: "draw",
      opponentName: null,
      bits: 50,
      packs: {},
      ratingChange: 0,
    });
    const card = within(screen.getByRole("region", { name: "Draw" }));
    expect(card.getByText("Opponent: Former player")).toBeTruthy();
    expect(card.queryByText(/Points/)).toBeNull();
    fireEvent.click(card.getByRole("button", { name: "Back to Friends" }));
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith({ section: CareerSection.FRIENDS.value });
  });

  it("waits until the saved match is the one the player just finished", async () => {
    vi.useFakeTimers();
    const { onReload, update } = renderMatch({ ...rankedWin, matchId: "earlier" });
    expect(screen.getByRole("status").textContent).toBe("Saving…");
    await act(() => vi.advanceTimersByTimeAsync(1200));
    expect(onReload).toHaveBeenCalledOnce();
    update(rankedWin);
    expect(screen.getByRole("heading", { name: "You won!" })).toBeTruthy();
    expect(screen.queryByText("Saving…")).toBeNull();
  });
});
