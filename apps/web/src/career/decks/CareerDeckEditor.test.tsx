import type { CareerCounts, CareerProfile, CareerState } from "@aegis/shared/career/CareerContracts";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import { CareerService } from "@aegis/shared/career/CareerService";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useState, type RefObject } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { careerApi } from "@/career/careerApi";
import { CareerDeckEditor } from "@/career/decks/CareerDeckEditor";
import type { CareerLeaveGuard } from "@/career/shell/CareerLeaveGuard";
import type { ShowCareerNotice } from "@/career/shell/ShowCareerNotice";
import { I18nProvider } from "@/i18n/I18nProvider";

const deck = { id: "deck-1", name: "Gaia Red", mainDeck: ["BT1-009", "BT1-009"], eggDeck: ["BT1-001"], updatedAt: 0 };

const profile: CareerProfile = {
  starters: ["agumon"],
  bits: 0,
  data: 1000,
  victories: [CareerService.LAB.foeId],
  goals: [],
  collection: { cards: {}, packs: {}, decks: [] },
  missions: [],
  choice: null,
  lastReward: null,
  mergedSeason: null,
  lastMatch: null,
  challenges: [],
};

type RenderParams = { mainDeck?: string[]; owned?: number; data?: number };

function renderEditor({ mainDeck = deck.mainDeck, owned = 3, data = profile.data }: RenderParams = {}) {
  const onNotice = vi.fn<ShowCareerNotice>();
  const edited = { ...deck, mainDeck };
  const leaveGuard: RefObject<CareerLeaveGuard | undefined> = { current: undefined };
  function Editor() {
    const [cards, setCards] = useState<CareerCounts>({ "BT1-009": owned, "BT1-001": 1, "BT1-010": 1 });
    const collection = { cards, packs: {}, decks: [edited] };
    return (
      <CareerDeckEditor
        image=""
        scope={CareerScope.JOURNEY.value}
        profile={{ ...profile, data, collection }}
        collection={collection}
        deck={edited}
        formats={["standard"]}
        initialFormat="standard"
        busy={false}
        run={async (action) => {
          const next = await action();
          setCards(next.profile!.collection.cards);
          return next;
        }}
        leaveGuard={leaveGuard}
        onNotice={onNotice}
        onBack={() => undefined}
        onCreated={() => undefined}
        onChooseSource={() => undefined}
      />
    );
  }
  const { container } = render(
    <I18nProvider>
      <Editor />
    </I18nProvider>,
  );
  return { container, leaveGuard, onNotice };
}

type TileParams = { container: HTMLElement; cardId: string };

type TapParams = { container: HTMLElement; cardId?: string };

function findTile({ container, cardId }: TileParams) {
  return container.querySelector<HTMLElement>(`[data-pool-card="${cardId}"]`)!;
}

function tapCard({ container, cardId = "BT1-009" }: TapParams) {
  fireEvent.click(findTile({ container, cardId }).querySelector("button")!);
}

function getDeckPreview() {
  return within(screen.getByRole("complementary", { name: "Deck information" }));
}

function closeMenu() {
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Close" }));
}

function useNarrowScreen() {
  const originalMatchMedia = window.matchMedia;
  vi.spyOn(window, "matchMedia").mockImplementation((query) => ({
    ...originalMatchMedia(query),
    matches: query.includes("width"),
  }));
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function listCards(container: HTMLElement) {
  return [...container.querySelectorAll("[data-pool-card]:not([data-missing])")]
    .map((card) => card.getAttribute("data-pool-card"))
    .sort();
}

it("opens a narrow screen on every owned card, and shows only the cards of the deck on request", () => {
  useNarrowScreen();
  const { container } = renderEditor();
  expect(listCards(container)).toEqual(["BT1-001", "BT1-009", "BT1-010"]);
  fireEvent.click(screen.getByRole("button", { name: "In deck" }));
  expect(listCards(container)).toEqual(["BT1-001", "BT1-009"]);
});

it("adds a copy with a tap up to the owned copies, and removes one with the minus key", () => {
  const { container, leaveGuard } = renderEditor();
  const tile = within(findTile({ container, cardId: "BT1-009" }));
  tapCard({ container });
  expect(tile.getByText("3/3")).toBeTruthy();
  expect(leaveGuard.current).toBeTruthy();
  tapCard({ container });
  expect(tile.getByText("3/3")).toBeTruthy();
  fireEvent.click(tile.getByRole("button", { name: "Remove Monodramon" }));
  expect(tile.getByText("2/3")).toBeTruthy();
});

it("says that the deck is full instead of adding a card", () => {
  const { container, leaveGuard, onNotice } = renderEditor({
    mainDeck: Array.from({ length: 50 }, (_, index) => (index < 2 ? "BT1-009" : "BT1-011")),
  });
  tapCard({ container });
  expect(onNotice).toHaveBeenCalledExactlyOnceWith("Full: remove a card", true);
  expect(leaveGuard.current).toBeUndefined();
});

it("lets the player leave an unchanged deck without a question", () => {
  expect(renderEditor().leaveGuard.current).toBeUndefined();
});

it("adds a card, then asks before the change is lost", () => {
  const { container, leaveGuard } = renderEditor();
  tapCard({ container });
  const leave = vi.fn<() => void>();
  act(() => leaveGuard.current?.(leave));
  const question = within(screen.getByRole("dialog", { name: "Unsaved changes" }));
  expect(leave).not.toHaveBeenCalled();
  fireEvent.click(question.getByRole("button", { name: "Discard" }));
  expect(leave).toHaveBeenCalledOnce();
});

it("opens the details from a deck card and changes its copies with the stepper", () => {
  renderEditor();
  const preview = getDeckPreview();
  fireEvent.click(preview.getByRole("button", { name: "Remove Monodramon" }));
  expect(screen.queryByRole("dialog", { name: "Monodramon" })).toBeNull();
  fireEvent.click(preview.getByRole("button", { name: "Monodramon, 1 in deck" }));
  const details = within(screen.getByRole("dialog", { name: "Monodramon" }));
  expect(details.getByRole("button", { name: "Remove Monodramon" })).toBeTruthy();
});

it("opens the menu with a long touch, and the end of that touch adds nothing", () => {
  vi.useFakeTimers();
  const { container, leaveGuard } = renderEditor();
  const card = findTile({ container, cardId: "BT1-009" }).querySelector("button")!;
  fireEvent.pointerDown(card, { pointerType: "touch", clientX: 10, clientY: 10 });
  act(() => vi.advanceTimersByTime(500));
  expect(screen.getByRole("dialog", { name: "Monodramon" })).toBeTruthy();
  act(() => vi.advanceTimersByTime(2000));
  fireEvent.pointerUp(card, { pointerType: "touch" });
  fireEvent.click(card);
  expect(leaveGuard.current).toBeUndefined();
  expect(screen.getByRole("dialog", { name: "Monodramon" })).toBeTruthy();
});

it("opens no menu when the finger scrolls", () => {
  vi.useFakeTimers();
  const { container } = renderEditor();
  const card = findTile({ container, cardId: "BT1-009" }).querySelector("button")!;
  fireEvent.pointerDown(card, { pointerType: "touch", clientX: 10, clientY: 10 });
  fireEvent.pointerMove(card, { pointerType: "touch", clientX: 10, clientY: 40 });
  act(() => vi.advanceTimersByTime(1000));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("opens the menu with a right click and with the menu key of a pool card and a deck card", () => {
  const { container } = renderEditor();
  const tile = findTile({ container, cardId: "BT1-009" });
  expect(fireEvent.contextMenu(tile.querySelector("button")!)).toBe(false);
  closeMenu();
  fireEvent.click(within(tile).getByRole("button", { name: "More actions for Monodramon" }));
  closeMenu();
  fireEvent.click(getDeckPreview().getByRole("button", { name: "More actions for Monodramon" }));
  fireEvent.click(screen.getByRole("button", { name: "Card details" }));
  expect(document.querySelector(".career-card-menu")).toBeNull();
  expect(screen.getByRole("dialog", { name: "Monodramon" })).toBeTruthy();
});

it("creates a missing card from its menu, and the next tap adds that copy", async () => {
  const { container } = renderEditor();
  const missing = container.querySelector<HTMLElement>("[data-missing]")!;
  const cardId = missing.dataset.poolCard!;
  const cards = { "BT1-009": 3, "BT1-001": 1, "BT1-010": 1, [cardId]: 1 };
  const craftCard = vi.spyOn(careerApi, "craftCards").mockResolvedValue({
    profile: { ...profile, collection: { cards, packs: {}, decks: [] } },
  } as unknown as CareerState);
  tapCard({ container, cardId });
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: /^Create: / }));
  });
  expect(craftCard).toHaveBeenCalledExactlyOnceWith({ cards: { [cardId]: 1 }, expectedOwned: { [cardId]: 0 } });
  expect(screen.queryByRole("dialog")).toBeNull();
  const tile = within(findTile({ container, cardId }));
  expect(tile.getByText("0/1")).toBeTruthy();
  tapCard({ container, cardId });
  expect(tile.getByText("1/1")).toBeTruthy();
});

it("creates multiple copies from the deck menu and caps the quantity at the affordable total", async () => {
  const { container } = renderEditor({ data: 400 });
  const cardId = "BT1-010";
  const craft = vi.spyOn(careerApi, "craftCards").mockResolvedValue({
    profile: { ...profile, collection: { ...profile.collection, cards: { [cardId]: 3, "BT1-009": 3, "BT1-001": 1 } } },
    league: { season: 1, week: 1, endsAt: 0, entry: null, standings: [] },
  });
  fireEvent.contextMenu(findTile({ container, cardId }).querySelector("button")!);
  const more = screen.getByRole("button", { name: "One more" });
  fireEvent.click(more);
  expect(more.hasAttribute("disabled")).toBe(true);
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Create: 400 Data" }));
  });
  expect(craft).toHaveBeenCalledExactlyOnceWith({ cards: { [cardId]: 2 }, expectedOwned: { [cardId]: 1 } });
  expect(within(findTile({ container, cardId })).getByText("0/3")).toBeTruthy();
});

it("says how much Data is missing, and offers to dismantle only a card that no deck uses", () => {
  const { container } = renderEditor({ data: 0 });
  const openMenu = (cardId: string) => fireEvent.contextMenu(findTile({ container, cardId }).querySelector("button")!);
  openMenu("BT1-009");
  expect(screen.queryByRole("button", { name: /^Take apart 1/ })).toBeNull();
  closeMenu();
  openMenu("BT1-010");
  expect(screen.getByRole("button", { name: /^Take apart 1/ })).toBeTruthy();
  closeMenu();
  tapCard({ container, cardId: container.querySelector<HTMLElement>("[data-missing]")!.dataset.poolCard! });
  expect(screen.getByRole("button", { name: /^Need \d+ Data$/ }).hasAttribute("disabled")).toBe(true);
});
