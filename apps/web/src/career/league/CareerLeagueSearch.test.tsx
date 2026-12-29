import { CareerLeagueBand } from "@aegis/shared/career/CareerLeagueBand";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CareerLeagueGame } from "@/career/league/CareerLeagueGame";
import { CareerLeagueSearch } from "@/career/league/CareerLeagueSearch";
import { createCareerDeckListing } from "@/career/createCareerDeckListing";
import { I18nProvider } from "@/i18n/I18nProvider";
import { DEFAULT_PLAYER } from "@/identity";

const starter = CareerStarter.AGUMON;

function expandCards(counts: readonly (readonly [string, number])[]): string[] {
  return counts.flatMap(([cardId, count]) => Array.from({ length: count }, () => cardId));
}

function renderSearch(mainDeck: string[]) {
  const deck = { id: "deck", name: "Deck", mainDeck, eggDeck: expandCards(starter.eggs), updatedAt: 0 };
  const band = CareerLeagueBand.STANDARD.value;
  const game: CareerLeagueGame = {
    band,
    isPractice: false,
    deck: createCareerDeckListing({ deck, format: band }),
  };
  const onPlay = vi.fn<(next: CareerLeagueGame) => void>();
  render(
    <I18nProvider>
      <CareerLeagueSearch game={game} player={DEFAULT_PLAYER} onPlay={onPlay} />
    </I18nProvider>,
  );
  return { game, onPlay };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("a league search without a rival", () => {
  it("sets the desktop scale only while the search is open", () => {
    renderSearch(expandCards(starter.main));
    const { style } = document.documentElement;
    expect(Number(style.getPropertyValue("--hud-scale"))).toBeGreaterThanOrEqual(1);
    cleanup();
    expect(style.getPropertyValue("--hud-scale")).toBe("");
  });

  it("keeps one Standard queue and still offers bot practice after two minutes", () => {
    const { game, onPlay } = renderSearch(expandCards(starter.main));
    act(() => vi.advanceTimersByTime(120_000));
    expect(screen.getByText("All sets")).toBeTruthy();
    expect(screen.getAllByRole("button")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Bot practice" }));
    expect(onPlay).toHaveBeenCalledWith({ ...game, isPractice: true });
  });
});
