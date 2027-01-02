import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { careerRegions } from "@aegis/shared/career/careerRegions";
import { getCareerOpenProducts } from "@aegis/shared/career/getCareerOpenProducts";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { getCareerProductName } from "@/career/getCareerProductName";
import type { CareerPackChoice } from "@/career/result/CareerPackChoice";
import { CareerPendingChoice } from "@/career/result/CareerPendingChoice";
import type { CareerPackOrder } from "@/career/shop/CareerPackOrder";
import { I18nProvider } from "@/i18n/I18nProvider";

const victories = careerRegions[0]!.foes.map(({ id }) => id);
const newestFirst = [...getCareerOpenProducts({ victories })].reverse();

const profile: CareerProfile = {
  starters: ["agumon"],
  bits: 0,
  data: 0,
  victories,
  goals: [],
  collection: { cards: {}, packs: {}, decks: [] },
  missions: [],
  choice: { foeId: "greymon" },
  lastReward: null,
  lastMatch: null,
  challenges: [],
  arenaWins: 0,
  roguelike: null,
};

function renderChoice({ isAccepted = true } = {}) {
  const onChoosePacks = vi.fn<(choice: CareerPackChoice) => Promise<boolean>>();
  const onOpenPacks = vi.fn<(packs: readonly CareerPackOrder[]) => void>();
  function City() {
    const [saved, setSaved] = useState(profile);
    onChoosePacks.mockImplementation(async () => {
      if (isAccepted) {
        setSaved({ ...profile, choice: null });
      }
      return isAccepted;
    });
    return (
      <CareerPendingChoice
        foeId={saved.choice?.foeId}
        profile={saved}
        busy={false}
        onChoosePacks={onChoosePacks}
        onOpenPacks={onOpenPacks}
      />
    );
  }
  render(
    <I18nProvider>
      <City />
    </I18nProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: /^Choose 5 boosters\. Greymon left you 5 boosters/ }));
  return { onChoosePacks, onOpenPacks };
}

const listCollections = () => [...document.querySelectorAll<HTMLElement>(".career-packs button")];
const getTakeButton = () => screen.getByRole<HTMLButtonElement>("button", { name: "Get boosters" });

async function takeNewest() {
  fireEvent.click(listCollections()[0]!);
  fireEvent.click(getTakeButton());
  return within(await screen.findByRole("dialog", { name: "Boosters received!" }));
}

afterEach(cleanup);

it("offers every open collection, newest first, and waits for a selection", () => {
  const { onChoosePacks } = renderChoice();
  expect(listCollections().map((button) => button.querySelector("strong")!.textContent)).toEqual(
    newestFirst.map(getCareerProductName),
  );
  expect(getTakeButton().disabled).toBe(true);
  fireEvent.click(listCollections()[1]!);
  const summary = within(screen.getByRole("status"));
  expect(summary.getByText(`5 ${newestFirst[1]} boosters`)).toBeTruthy();
  expect(summary.getByText(/^Cards you are missing: \d+$/)).toBeTruthy();
  expect(onChoosePacks).not.toHaveBeenCalled();
});

it("claims the selected collection once, then opens the boosters at once", async () => {
  const { onChoosePacks, onOpenPacks } = renderChoice();
  const received = await takeNewest();
  expect(onChoosePacks).toHaveBeenCalledExactlyOnceWith({ foeId: "greymon", productId: newestFirst[0] });
  expect(screen.queryByRole("button", { name: /^Choose 5 boosters/ })).toBeNull();
  const open = received.getByRole("button", { name: "Open now" });
  expect(document.activeElement).toBe(open);
  fireEvent.click(open);
  expect(onOpenPacks).toHaveBeenCalledExactlyOnceWith([{ productId: newestFirst[0], amount: 5 }]);
});

it("keeps the boosters sealed for later", async () => {
  const { onOpenPacks } = renderChoice();
  const received = await takeNewest();
  fireEvent.click(received.getByRole("button", { name: "Later" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(onOpenPacks).not.toHaveBeenCalled();
});

it("stays on the selection when the claim fails", async () => {
  const { onChoosePacks } = renderChoice({ isAccepted: false });
  fireEvent.click(listCollections()[0]!);
  fireEvent.click(getTakeButton());
  await vi.waitFor(() => expect(onChoosePacks).toHaveBeenCalledOnce());
  expect(screen.getByRole("dialog", { name: "Choose a collection" })).toBeTruthy();
  expect(getTakeButton().disabled).toBe(false);
});
