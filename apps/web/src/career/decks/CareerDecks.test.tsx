import { CareerDeckSource } from "@/career/decks/CareerDeckSource";
import { careerDeckLimits } from "@aegis/shared/career/careerDeckLimits";
import { careerAreas } from "@aegis/shared/career/careerAreas";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { listCareerFormats } from "@/career/decks/listCareerFormats";
import { toCountMap } from "@/screens/deckCounts";
import type { CareerCollection, CareerProfile, CareerState } from "@aegis/shared/career/CareerContracts";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import { CareerService } from "@aegis/shared/career/CareerService";
import { getCareerCraftCost } from "@aegis/shared/career/getCareerCraftCost";
import { getCareerCraftableCards } from "@aegis/shared/career/getCareerCraftableCards";
import type { CommunityDeckCardsPage } from "@aegis/shared/decks/CommunityDeckCardsPage";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState, type RefObject } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { careerDeckOrderPreference } from "@/career/careerDeckOrderPreference";
import { careerApi } from "@/career/careerApi";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { CareerDeckOrder } from "@/career/decks/CareerDeckOrder";
import { CareerDecks } from "@/career/decks/CareerDecks";
import type { CareerLeaveGuard } from "@/career/shell/CareerLeaveGuard";
import { communityApi } from "@/community/client";
import type { DeckListing } from "@/game/decks";
import { famousDeckCache } from "@/game/famousDeckCache";
import { I18nProvider } from "@/i18n/I18nProvider";

type DeckParams = { name: string; mainDeck: string[] };

function createDeck({ name, mainDeck }: DeckParams): DeckListing {
  return { id: name, name, mainDeck, eggDeck: [], blurb: "", color: "Red" };
}

const accountDecks = [
  createDeck({ name: "Nothing yet", mainDeck: Array<string>(4).fill("BT1-011") }),
  createDeck({
    name: "Half there",
    mainDeck: [...Array<string>(2).fill("BT1-009"), ...Array<string>(2).fill("BT1-010"), "BT6-010"],
  }),
  createDeck({ name: "Complete", mainDeck: Array<string>(3).fill("BT1-009") }),
  createDeck({ name: "Without cards", mainDeck: [] }),
];
const collection: CareerCollection = { cards: { "BT1-009": 3 }, packs: {}, decks: [] };
const profile: CareerProfile = {
  starters: ["agumon"],
  bits: 0,
  data: 1000,
  victories: [CareerService.LAB.foeId],
  goals: [],
  collection,
  missions: [],
  choice: null,
  lastReward: null,
  mergedSeason: null,
  lastMatch: null,
  challenges: [],
};

type RenderParams = { startId?: string; overrides?: Partial<CareerProfile>; sources?: DeckListing[] };

function renderDecks({ startId, overrides = {}, sources = accountDecks }: RenderParams = {}) {
  const onNavigate = vi.fn<(route: CareerRoute) => void>();
  const formats = overrides.victories?.length
    ? listCareerFormats({ victories: overrides.victories })
    : (["BT5", "EX9"] as const);
  const leaveGuard: RefObject<CareerLeaveGuard | undefined> = { current: undefined };
  function Decks() {
    const [id, setId] = useState(startId);
    const [cards, setCards] = useState(overrides.collection ?? collection);
    return (
      <CareerDecks
        scope={CareerScope.JOURNEY.value}
        id={id}
        profile={{ ...profile, ...overrides, collection: cards }}
        collection={cards}
        formats={formats}
        getFormat={() => formats.at(-1)!}
        accountDecks={sources}
        busy={false}
        run={async (action) => {
          const next = await action().catch(() => undefined);
          if (next) {
            setCards(next.profile!.collection);
          }
          return next;
        }}
        leaveGuard={leaveGuard}
        onNotice={() => undefined}
        onNavigate={(route) => {
          onNavigate(route);
          setId(route.id);
        }}
      />
    );
  }
  const { container } = render(
    <I18nProvider>
      <Decks />
    </I18nProvider>,
  );
  return { container, onNavigate, leaveGuard };
}

function press(name: string | RegExp) {
  fireEvent.click(screen.getByRole("button", { name }));
}

function chooseSet(label: string) {
  fireEvent.keyDown(screen.getByRole("combobox", { name: "Set" }), { key: "ArrowDown" });
  fireEvent.click(screen.getByRole("option", { name: label }));
}

function listNames(container: HTMLElement) {
  return [...container.querySelectorAll(".career-deck-card strong")].map((name) => name.textContent);
}

type TileParams = { container: HTMLElement; cardId: string };

function getTile({ container, cardId }: TileParams) {
  return within(container.querySelector<HTMLElement>(`[data-pool-card="${cardId}"]`)!);
}

function listDeckCopies(container: HTMLElement) {
  return [...container.querySelectorAll<HTMLElement>("[data-pool-card]")].map(
    (tile) => `${tile.dataset.poolCard} ${tile.querySelector(".deck-copy-count")!.textContent}`,
  );
}

function getSaveButton() {
  return screen.getAllByRole<HTMLButtonElement>("button", { name: /^Save deck/ })[0]!;
}

function mockOwned(cards: CareerCollection["cards"]) {
  return { profile: { ...profile, collection: { ...collection, cards } } } as unknown as CareerState;
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  famousDeckCache.catalog = undefined;
  vi.restoreAllMocks();
});

it("offers an empty deck and three deck sources for a new deck", () => {
  const { onNavigate } = renderDecks();
  press(/New deck/);
  const menu = within(screen.getByRole("dialog"));
  const starts = menu.getAllByRole("button").map((button) => button.textContent);
  expect(starts.slice(-4)).toEqual(["Empty deck", "My Aegis decks", "Community decks", "Famous decks"]);
  press("Empty deck");
  expect(onNavigate).toHaveBeenCalledExactlyOnceWith({ section: CareerSection.DECKS.value, id: "new" });
});

it("lists account decks from the newest set and remembers another order", () => {
  const { container } = renderDecks({ startId: CareerDeckSource.ACCOUNT.value });
  expect(listNames(container)).toEqual(["Half there", "Complete", "Nothing yet"]);
  expect(screen.getByRole("button", { name: /Half there/ }).textContent).toContain("BT6");
  fireEvent.keyDown(screen.getByRole("combobox", { name: "Sort" }), { key: "ArrowDown" });
  fireEvent.click(screen.getByRole("option", { name: "Most owned" }));
  expect(listNames(container)).toEqual(["Complete", "Half there", "Nothing yet"]);
  cleanup();
  expect(listNames(renderDecks({ startId: CareerDeckSource.ACCOUNT.value }).container)).toEqual([
    "Complete",
    "Half there",
    "Nothing yet",
  ]);
});

it("labels and orders famous decks by the format they were played in", () => {
  const older = createDeck({ name: "Older format", mainDeck: ["BT5-010"] });
  const newer = createDeck({ name: "Newer format", mainDeck: ["BT1-009"] });
  famousDeckCache.catalog = {
    groups: [
      { collection: "BT2", decks: [older] },
      { collection: "BT10", decks: [newer] },
    ],
    decks: [older, newer],
  };
  const { container } = renderDecks({ startId: CareerDeckSource.FAMOUS.value });
  expect(listNames(container)).toEqual(["Newer format", "Older format"]);
  expect([...container.querySelectorAll(".career-deck-card__set")].map((set) => set.textContent)).toEqual([
    "BT10",
    "BT2",
  ]);
});

it("filters famous decks by their event set through EX9 inclusive, independently of the cards and sort", () => {
  const early = createDeck({ name: "Early", mainDeck: ["BT1-010"] });
  const boundary = createDeck({ name: "Boundary", mainDeck: ["BT1-010"] });
  const later = createDeck({ name: "Later", mainDeck: ["BT1-009"] });
  famousDeckCache.catalog = {
    groups: [
      { collection: "BT21", decks: [early] },
      { collection: "EX9", decks: [boundary] },
      { collection: "EX13", decks: [later] },
    ],
    decks: [early, boundary, later],
  };
  const { container } = renderDecks({ startId: CareerDeckSource.FAMOUS.value });
  expect(listNames(container)).toEqual(["Boundary", "Early"]);
  chooseSet("All sets");
  expect(listNames(container)).toEqual(["Later", "Boundary", "Early"]);
  fireEvent.keyDown(screen.getByRole("combobox", { name: "Sort" }), { key: "ArrowDown" });
  fireEvent.click(screen.getByRole("option", { name: "Most owned" }));
  chooseSet("Up to EX9");
  expect(listNames(container)).toEqual(["Boundary", "Early"]);
  chooseSet("Up to BT5");
  expect(listNames(container)).toEqual([]);
});

it("filters account decks by their newest regular set, including eggs, and keeps the search active", () => {
  const sources = [
    createDeck({ name: "Red early", mainDeck: ["BT1-009", "P-251"] }),
    createDeck({ name: "Blue early", mainDeck: ["BT1-010"] }),
    { ...createDeck({ name: "Red eggs", mainDeck: ["BT1-009"] }), eggDeck: ["BT22-001"] },
    createDeck({ name: "Red later", mainDeck: ["BT6-010"] }),
  ];
  const { container } = renderDecks({ startId: CareerDeckSource.ACCOUNT.value, sources });
  expect(listNames(container)).toEqual(["Red later", "Red early", "Blue early"]);
  press("Search decks…");
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "red" } });
  chooseSet("Up to BT5");
  expect(listNames(container)).toEqual(["Red early"]);
  chooseSet("All sets");
  expect(listNames(container)).toEqual(["Red eggs", "Red later", "Red early"]);
});

it("falls back to the newest sets when the remembered order is unknown", () => {
  localStorage.setItem("aegis.career.deckOrder", "constructor");
  expect(careerDeckOrderPreference.read()).toBe(CareerDeckOrder.NEWEST.value);
});

it("keeps a deck without owned cards in the list and searches by name", () => {
  const { container } = renderDecks({ startId: CareerDeckSource.ACCOUNT.value });
  expect(screen.getByRole("button", { name: /Half there/ }).textContent).toContain("Owned 2/5");
  expect(screen.getByRole("button", { name: /Nothing yet/ }).textContent).toContain("Owned 0/4");
  press("Search decks…");
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "half" } });
  expect(listNames(container)).toEqual(["Half there"]);
});

it("opens the whole list in the deck tab, marks the missing copies and blocks saving", () => {
  const saveDeck = vi.spyOn(careerApi, "saveDeck");
  const { container } = renderDecks({ startId: CareerDeckSource.ACCOUNT.value });
  press(/Half there/);
  expect(screen.getByRole("button", { name: "In deck" }).getAttribute("aria-pressed")).toBe("true");
  expect(listDeckCopies(container).sort()).toEqual(["BT1-009 2/3", "BT1-010 2/0", "BT6-010 1/0"]);
  expect(getTile({ container, cardId: "BT1-010" }).getByText("Missing").textContent).toBe("Missing 2");
  expect(getTile({ container, cardId: "BT1-009" }).queryByText("Missing")).toBeNull();
  expect(getSaveButton().disabled).toBe(true);
  expect(getSaveButton().textContent).toBe("Missing cards: 3");
  press(/^Missing cards: 3/);
  expect(getCareerCraftableCards(profile).has("BT1-010")).toBe(true);
  expect(within(screen.getByRole("region", { name: "Create now" })).getAllByRole("button")).toHaveLength(1);
  expect(within(screen.getByRole("region", { name: "Not available yet" })).getAllByRole("button")).toHaveLength(1);
  expect(saveDeck).not.toHaveBeenCalled();
});

it("keeps every restricted copy visible without charging for it or allowing a save", () => {
  const sources = [createDeck({ name: "Limited", mainDeck: Array<string>(4).fill("BT2-047") })];
  const owned = { ...collection, cards: { "BT2-047": 4 } };
  const { container, leaveGuard } = renderDecks({
    startId: CareerDeckSource.ACCOUNT.value,
    overrides: { collection: owned },
    sources,
  });
  expect(screen.getByRole("button", { name: /Limited/ }).textContent).toContain("Owned 4/4");
  press(/Limited/);
  expect(listDeckCopies(container)).toEqual(["BT2-047 4/4"]);
  expect(screen.queryByRole("button", { name: /^Create all/ })).toBeNull();
  expect(screen.queryByRole("button", { name: /^Missing cards/ })).toBeNull();
  expect(getSaveButton().disabled).toBe(true);
  act(() => leaveGuard.current?.(() => undefined));
  const dialog = within(screen.getByRole("dialog", { name: "Unsaved changes" }));
  expect(dialog.getByRole<HTMLButtonElement>("button", { name: "Save deck" }).disabled).toBe(true);
});

it("charges only for missing main and egg copies and keeps the draft intact until the player saves", async () => {
  const mainDeck = [...Array<string>(4).fill("BT1-009"), "BT1-010"];
  const eggDeck = Array<string>(2).fill("BT1-001");
  const source = { ...createDeck({ name: "Ready to build", mainDeck }), eggDeck };
  const cards = { "BT1-009": 4, "BT1-010": 1, "BT1-001": 2 };
  const craftCards = vi.spyOn(careerApi, "craftCards").mockResolvedValue(mockOwned(cards));
  const saveDeck = vi.spyOn(careerApi, "saveDeck").mockResolvedValue({ ...mockOwned(cards), savedDeckId: "saved" });
  const { container } = renderDecks({ startId: CareerDeckSource.ACCOUNT.value, sources: [source] });
  press(/Ready to build/);
  expect(listDeckCopies(container).sort()).toEqual(["BT1-001 2/0", "BT1-009 4/3", "BT1-010 1/0"]);
  expect(getSaveButton().disabled).toBe(true);
  press(/^Create all/);
  press("Cancel");
  expect(craftCards).not.toHaveBeenCalled();
  press(/^Create all/);
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Create all" }));
  await waitFor(() => expect(getSaveButton().disabled).toBe(false));
  expect(craftCards).toHaveBeenCalledExactlyOnceWith({
    cards: { "BT1-009": 1, "BT1-010": 1, "BT1-001": 2 },
    expectedOwned: { "BT1-009": 3, "BT1-010": 0, "BT1-001": 0 },
    requiresDeckSlot: true,
  });
  expect(container.querySelector(".deck-missing-tag")).toBeNull();
  expect(saveDeck).not.toHaveBeenCalled();
  await act(async () => fireEvent.click(getSaveButton()));
  expect(saveDeck).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ name: source.name, mainDeck, eggDeck }));
});

it("creates every available copy at once after a question about the cost", async () => {
  const craftCards = vi.spyOn(careerApi, "craftCards").mockResolvedValue(mockOwned({ "BT1-009": 3, "BT1-010": 2 }));
  const { container } = renderDecks({ startId: CareerDeckSource.ACCOUNT.value });
  press(/Half there/);
  const cost = 2 * getCareerCraftCost({ cardId: "BT1-010" })!;
  expect(screen.getByText("Still missing: 1")).toBeTruthy();
  press(`Create all · ${cost} Data`);
  const question = within(screen.getByRole("dialog", { name: "Cards to create: 2" }));
  expect(
    question.getByText(`Cost: ${cost} Data. Remaining balance: ${1000 - cost} Data. Still missing: 1.`),
  ).toBeTruthy();
  expect(craftCards).not.toHaveBeenCalled();
  fireEvent.click(question.getByRole("button", { name: "Create all" }));
  expect(await screen.findByRole("button", { name: "Missing cards: 1" })).toBeTruthy();
  expect(craftCards).toHaveBeenCalledExactlyOnceWith({
    cards: { "BT1-010": 2 },
    expectedOwned: { "BT1-010": 0 },
    requiresDeckSlot: true,
  });
  expect(listDeckCopies(container)).toContain("BT1-010 2/2");
  expect(screen.queryByRole("button", { name: /^Create all/ })).toBeNull();
  expect(getSaveButton().disabled).toBe(true);
});

it("keeps every copy missing when creating them fails", async () => {
  const craftCards = vi.spyOn(careerApi, "craftCards").mockRejectedValue(new Error("not-enough-data"));
  const { container } = renderDecks({ startId: CareerDeckSource.ACCOUNT.value });
  press(/Half there/);
  press(/^Create all/);
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Create all" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(craftCards).toHaveBeenCalledOnce();
  expect(listDeckCopies(container)).toContain("BT1-010 2/0");
  expect(getSaveButton().textContent).toBe("Missing cards: 3");
});

it("shows the cost but creates nothing when the player has too little Data", () => {
  renderDecks({ startId: CareerDeckSource.ACCOUNT.value, overrides: { data: 10 } });
  press(/Half there/);
  expect(screen.getByRole<HTMLButtonElement>("button", { name: /^Create all · \d+ Data$/ }).disabled).toBe(true);
  expect(screen.getByText(/^Need \d+ Data$/)).toBeTruthy();
});

it("offers no creation while the Lab is closed", () => {
  renderDecks({ startId: CareerDeckSource.ACCOUNT.value, overrides: { victories: [] } });
  press(/Half there/);
  expect(screen.queryByRole("button", { name: /^Create all/ })).toBeNull();
  expect(screen.getByRole("button", { name: "Remove missing" })).toBeTruthy();
});

it("removes the missing copies, so the player can save the owned cards", async () => {
  const saveDeck = vi
    .spyOn(careerApi, "saveDeck")
    .mockResolvedValue({ ...mockOwned(collection.cards), savedDeckId: "saved" });
  const { container } = renderDecks({ startId: CareerDeckSource.ACCOUNT.value });
  press(/Half there/);
  press("Remove missing");
  expect(listDeckCopies(container)).toEqual(["BT1-009 2/3"]);
  expect(screen.queryByRole("button", { name: /^Missing cards/ })).toBeNull();
  await act(async () => fireEvent.click(getSaveButton()));
  expect(saveDeck).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ name: "Half there", mainDeck: ["BT1-009", "BT1-009"], eggDeck: [] }),
  );
});

it("updates the missing copies when the player creates one or takes one out", async () => {
  const craft = vi.spyOn(careerApi, "craftCards").mockResolvedValue(mockOwned({ "BT1-009": 3, "BT1-010": 1 }));
  const { container } = renderDecks({ startId: CareerDeckSource.ACCOUNT.value });
  press(/Half there/);
  fireEvent.click(getTile({ container, cardId: "BT1-010" }).getAllByRole("button")[0]!);
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /^Create: / }));
  expect(await screen.findByRole("button", { name: /^Missing cards: 2/ })).toBeTruthy();
  expect(craft).toHaveBeenCalledWith({
    cards: { "BT1-010": 1 },
    expectedOwned: { "BT1-010": 0 },
    requiresDeckSlot: true,
  });
  expect(listDeckCopies(container)).toContain("BT1-010 2/1");
  fireEvent.click(getTile({ container, cardId: "BT6-010" }).getByRole("button", { name: /^Remove/ }));
  expect(screen.getByRole("button", { name: "Missing cards: 1" })).toBeTruthy();
  fireEvent.click(getTile({ container, cardId: "BT1-010" }).getByRole("button", { name: /^Remove/ }));
  expect(getSaveButton().disabled).toBe(false);
});

it("offers the deck sources again from an empty new deck", () => {
  const { onNavigate } = renderDecks({ startId: "new" });
  press("Start from another deck");
  expect(within(screen.getByRole("dialog")).queryByRole("button", { name: "Empty deck" })).toBeNull();
  press("My Aegis decks");
  expect(onNavigate).toHaveBeenCalledExactlyOnceWith({ section: CareerSection.DECKS.value, id: "from-account" });
});

it("loads community decks one page at a time and keeps them in order", async () => {
  type PageParams = DeckParams & { hasMore: boolean };

  function createPage({ name, mainDeck, hasMore }: PageParams): CommunityDeckCardsPage {
    const deck = { id: name, name, colors: ["Red"], author: { id: "1", displayName: "Tamer" }, coverCardId: null };
    return { decks: [{ ...deck, mainDeck, eggDeck: [] }], hasMore } as unknown as CommunityDeckCardsPage;
  }
  const browseCards = vi
    .spyOn(communityApi, "browseCards")
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce(createPage({ name: "First page", mainDeck: ["BT1-011"], hasMore: true }))
    .mockResolvedValueOnce(createPage({ name: "Second page", mainDeck: ["BT1-009"], hasMore: false }));
  const { container } = renderDecks({ startId: CareerDeckSource.COMMUNITY.value });
  expect(await screen.findByText("Could not load community decks.")).toBeTruthy();
  press("Retry");
  expect(await screen.findByText("First page")).toBeTruthy();
  press("Load more");
  expect(await screen.findByText("Second page")).toBeTruthy();
  expect(listNames(container)).toEqual(["Second page", "First page"]);
  expect(screen.queryByRole("button", { name: "Load more" })).toBeNull();
  expect(browseCards.mock.calls.map(([query]) => query.page)).toEqual([0, 0, 1]);
  expect(browseCards).toHaveBeenLastCalledWith({ search: "", page: 1, through: "EX9" });
  browseCards.mockResolvedValueOnce(createPage({ name: "Filtered", mainDeck: ["BT1-009"], hasMore: false }));
  chooseSet("Up to BT5");
  expect(await screen.findByText("Filtered")).toBeTruthy();
  expect(browseCards).toHaveBeenLastCalledWith({ search: "", page: 0, through: "BT5" });
  expect(listNames(container)).toEqual(["Filtered"]);
});

it("lets a completed Journey save a Standard list from the final unlock", () => {
  const victories = careerAreas.flatMap(({ foes }) => foes.map(({ id }) => id));
  expect(listCareerFormats({ victories: victories.slice(0, -1) }).at(-1)).toBe("BT26");
  const main = CareerStarter.AGUMON.main.flatMap(([id, count]) => Array<string>(count).fill(id));
  main[0] = "EX13-010";
  const source = createDeck({ name: "Final list", mainDeck: main });
  renderDecks({
    startId: CareerDeckSource.ACCOUNT.value,
    overrides: { victories, collection: { ...collection, cards: toCountMap(main) } },
    sources: [source],
  });
  expect(screen.getByRole("combobox", { name: "Set" }).textContent).toBe("All sets");
  press(/Final list/);
  expect(getSaveButton().disabled).toBe(false);
});

it("respects the same restricted copy limit in the single-card and batch creation menus", () => {
  const source = createDeck({ name: "Limited", mainDeck: Array<string>(4).fill("BT2-047") });
  const { container } = renderDecks({
    startId: CareerDeckSource.ACCOUNT.value,
    overrides: { data: 10000 },
    sources: [source],
  });
  press(/Limited/);
  press(/^Missing cards: 4/);
  expect(within(screen.getByRole("region", { name: "Create now" })).getByText("×1")).toBeTruthy();
  fireEvent.click(getTile({ container, cardId: "BT2-047" }).getAllByRole("button")[0]!);
  const more = within(screen.getByRole("dialog")).getByRole<HTMLButtonElement>("button", { name: "One more" });
  expect(more.disabled).toBe(true);
});

it("keeps editing the ID returned by the server when another tab also added a deck", async () => {
  const other = { ...createDeck({ name: "Other tab", mainDeck: ["BT1-009"] }), id: "other", updatedAt: 1 };
  const mine = { ...accountDecks[2]!, id: "mine", updatedAt: 2 };
  const saved = {
    ...mockOwned(collection.cards),
    profile: { ...profile, collection: { ...collection, decks: [other, mine] } },
    savedDeckId: mine.id,
  };
  const request = vi.spyOn(careerApi, "saveDeck").mockResolvedValue(saved);
  const { onNavigate, container } = renderDecks({ startId: CareerDeckSource.ACCOUNT.value });
  press(/Complete/);
  await act(async () => fireEvent.click(getSaveButton()));
  expect(onNavigate).toHaveBeenLastCalledWith({ section: CareerSection.DECKS.value, id: mine.id });
  fireEvent.click(getTile({ container, cardId: "BT1-009" }).getByRole("button", { name: /^Remove/ }));
  await act(async () => fireEvent.click(getSaveButton()));
  expect(request).toHaveBeenCalledTimes(2);
  expect(request).toHaveBeenLastCalledWith(expect.objectContaining({ id: mine.id, mainDeck: ["BT1-009", "BT1-009"] }));
});

it("counts missing eggs in both the source list and the draft", () => {
  const mainDeck = CareerStarter.AGUMON.main.flatMap(([id, count]) => Array<string>(count).fill(id));
  const source = { ...createDeck({ name: "Red starter", mainDeck }), eggDeck: Array<string>(4).fill("ST1-01") };
  renderDecks({
    startId: CareerDeckSource.ACCOUNT.value,
    overrides: { collection: { ...collection, cards: toCountMap(mainDeck) } },
    sources: [source],
  });
  expect(screen.getByRole("button", { name: /Red starter/ }).textContent).toContain("50/54");
  press(/Red starter/);
  expect(screen.getByRole("button", { name: /^Missing cards: 4/ })).toBeTruthy();
  expect(getSaveButton().disabled).toBe(true);
});

it("blocks both ways to craft and both save actions for a new deck when all slots are in use", () => {
  const decks = Array.from({ length: careerDeckLimits.decksPerCollection }, (_, index) => ({
    ...createDeck({ name: `Owned ${index}`, mainDeck: ["BT1-009"] }),
    updatedAt: index,
  }));
  const { container, leaveGuard } = renderDecks({
    startId: CareerDeckSource.ACCOUNT.value,
    overrides: { collection: { ...collection, decks } },
  });
  press(/Half there/);
  expect(getSaveButton().disabled).toBe(true);
  expect(getSaveButton().textContent).toContain("Max 30 decks");
  expect(screen.queryByRole("button", { name: /^Create all/ })).toBeNull();
  fireEvent.click(getTile({ container, cardId: "BT1-010" }).getAllByRole("button")[0]!);
  const menu = within(screen.getByRole("dialog"));
  expect(menu.queryByRole("button", { name: /^Create: / })).toBeNull();
  fireEvent.click(menu.getByRole("button", { name: "Close" }));
  act(() => leaveGuard.current?.(() => undefined));
  const leave = within(screen.getByRole("dialog", { name: "Unsaved changes" }));
  expect(leave.getByRole<HTMLButtonElement>("button", { name: "Save deck" }).disabled).toBe(true);
});
