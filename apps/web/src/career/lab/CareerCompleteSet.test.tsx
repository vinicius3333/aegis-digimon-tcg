import type { CareerCounts, CareerProfile } from "@aegis/shared/career/CareerContracts";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { CareerCompleteSet } from "@/career/lab/CareerCompleteSet";
import { I18nProvider } from "@/i18n/I18nProvider";

afterEach(cleanup);

function renderSet(data: number) {
  const starter = CareerStarter.AGUMON;
  const cards: CareerCounts = Object.fromEntries([...starter.main, ...starter.eggs]);
  cards["ST1-02"] = 0;
  cards["ST1-03"] = 1;
  const profile: CareerProfile = {
    starters: [starter.value],
    bits: 0,
    data,
    victories: [],
    goals: [],
    missions: [],
    collection: { cards, decks: [], packs: {} },
    choice: null,
    lastReward: null,
    lastMatch: null,
    challenges: [],
    arenaWins: 0,
    roguelike: null,
  };
  const onCreate = vi.fn<(cards: CareerCounts) => Promise<boolean>>().mockResolvedValue(true);
  render(
    <I18nProvider>
      <CareerCompleteSet
        profile={profile}
        initialSet="ST1"
        busy={false}
        onCreate={onCreate}
        onClose={vi.fn<() => void>()}
      />
    </I18nProvider>,
  );
  return onCreate;
}

it("reviews the chosen copy target and charges only for the missing copies after confirmation", async () => {
  const onCreate = renderSet(1000);
  fireEvent.click(screen.getByRole("button", { name: "One more" }));
  fireEvent.click(screen.getByRole("button", { name: "Create all" }));
  expect(screen.getByText("ST1 · Cards to create: 3")).toBeTruthy();
  expect(onCreate).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(onCreate).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Create all" }));
  fireEvent.click(screen.getByRole("button", { name: "Create all" }));
  await waitFor(() => expect(screen.getByText("Complete set")).toBeTruthy());
  expect(onCreate).toHaveBeenCalledExactlyOnceWith({ "ST1-02": 2, "ST1-03": 1 });
});

it("shows the Data shortfall and never buys a partial set", () => {
  const onCreate = renderSet(15);
  const action = screen.getByRole("button", { name: "Need 25 Data" });
  expect(action.hasAttribute("disabled")).toBe(true);
  fireEvent.click(action);
  expect(onCreate).not.toHaveBeenCalled();
});
