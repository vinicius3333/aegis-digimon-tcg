import type { CareerDeck, CareerProfile, CareerState } from "@aegis/shared/career/CareerContracts";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { Perk } from "@aegis/shared/roguelike/Perk";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState, type RefObject } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { careerApi } from "@/career/careerApi";
import { careerDeckPreference } from "@/career/careerDeckPreference";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerDeckSource } from "@/career/decks/CareerDeckSource";
import { expandCareerCounts } from "@/career/deckView/expandCareerCounts";
import { RoguelikeDecks } from "@/career/roguelike/RoguelikeDecks";
import type { CareerLeaveGuard } from "@/career/shell/CareerLeaveGuard";
import { I18nProvider } from "@/i18n/I18nProvider";

const { AGUMON } = CareerStarter;
const deck: CareerDeck = {
  id: "first",
  name: "First deck",
  mainDeck: expandCareerCounts(AGUMON.main),
  eggDeck: expandCareerCounts(AGUMON.eggs),
  updatedAt: 0,
};
const profile: CareerProfile = {
  starters: ["agumon"],
  bits: 0,
  data: 0,
  victories: ["agumon"],
  goals: [],
  collection: { cards: Object.fromEntries([...AGUMON.main, ...AGUMON.eggs]), packs: {}, decks: [deck] },
  missions: [],
  choice: null,
  lastReward: null,
  lastMatch: null,
  challenges: [],
  arenaWins: 1,
  roguelike: {
    id: "run",
    status: "playing",
    wins: 1,
    hearts: 2,
    fullGames: 2,
    perks: [Perk.FORTRESS.value, Perk.POWER.value],
    offer: [],
    lastMatch: null,
  },
};

function renderEditor(startId: string) {
  const onNavigate = vi.fn<(route: CareerRoute) => void>();
  const leaveGuard: RefObject<CareerLeaveGuard | undefined> = { current: undefined };
  vi.spyOn(careerApi, "saveDeck").mockImplementation(async ({ id }) => {
    const state = { profile, savedDeckId: id ?? "created" };
    return state as unknown as CareerState & { savedDeckId: string };
  });
  function Decks() {
    const [id, setId] = useState<string | undefined>(startId);
    return (
      <RoguelikeDecks
        id={id}
        profile={profile}
        accountDecks={[deck].map((entry) => ({ ...entry, id: "site", blurb: "", color: "Red" as const }))}
        busy={false}
        run={(action) => action()}
        leaveGuard={leaveGuard}
        onNotice={() => undefined}
        onNavigate={(route) => {
          onNavigate(route);
          setId(route.id);
        }}
      />
    );
  }
  render(
    <I18nProvider>
      <Decks />
    </I18nProvider>,
  );
  return onNavigate;
}

function removeOneCard() {
  const tile = document.querySelector<HTMLElement>(`[data-pool-card="${deck.mainDeck[0]}"]`)!;
  fireEvent.click(tile.querySelector<HTMLElement>("button[aria-label^='Remove']")!);
}

function save() {
  fireEvent.click(screen.getAllByRole("button", { name: /^Save deck/ })[0]!);
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("the deck editor of the Arena", () => {
  it("shows the current perks with their short effect", () => {
    renderEditor("first");
    const row = screen.getByRole("heading", { name: "Perks you chose" }).parentElement!;
    expect(row.textContent).toContain("FortressBlocker, Reboot");
    expect(row.textContent).toContain("Power+3,000 DP");
  });

  it("brings the player back with the new legal deck selected", async () => {
    const onNavigate = renderEditor(CareerDeckSource.ACCOUNT.value);
    fireEvent.click(await screen.findByRole("button", { name: /First deck/ }));
    expect(onNavigate).toHaveBeenLastCalledWith({ section: "roguelike-decks", id: "new" });
    save();
    await waitFor(() => expect(onNavigate).toHaveBeenLastCalledWith({ section: "roguelike" }));
    expect(careerDeckPreference.read()).toBe("created");
  });

  it("stays in the editor and selects nothing after saving a deck that is not legal", async () => {
    const onNavigate = renderEditor("first");
    removeOneCard();
    save();
    await waitFor(() => expect(screen.queryByText("Unsaved changes")).toBeNull());
    expect(careerApi.saveDeck).toHaveBeenCalledOnce();
    expect(onNavigate).not.toHaveBeenCalled();
    expect(careerDeckPreference.read()).toBeUndefined();
  });
});
