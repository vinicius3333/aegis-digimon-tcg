import type { CareerProfile, CareerState } from "@aegis/shared/career/CareerContracts";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import type { CareerTrade, CareerTrades } from "@aegis/shared/career/trades/CareerTradeContracts";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CareerRoute } from "@/career/CareerRoute";
import { expandCareerCounts } from "@/career/deckView/expandCareerCounts";
import type { CareerFriendGame } from "@/career/friends/CareerFriendGame";
import { CareerFriends } from "@/career/friends/CareerFriends";
import { findPadDefault } from "@/career/gamepad/findPadDefault";
import type { RunCareerAction } from "@/career/useCareer";
import { I18nProvider } from "@/i18n/I18nProvider";
import type { SocialConnection } from "@/social/SocialConnection";
import { SocialContext } from "@/social/SocialContext";

const { AGUMON } = CareerStarter;
const deck = {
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
  victories: [],
  goals: [],
  collection: { cards: Object.fromEntries([...AGUMON.main, ...AGUMON.eggs]), packs: {}, decks: [deck] },
  missions: [],
  choice: null,
  lastReward: null,
  lastMatch: null,
  challenges: [],
  arenaWins: 0,
  roguelike: null,
};
const state: CareerState = {
  profile,
};
const sora = { accountId: "sora", displayName: "Sora", avatarId: null, avatarUrl: null, since: 0 };
const joe = { ...sora, accountId: "joe", displayName: "Joe" };
const friends = [
  { ...joe, hasCareer: false },
  { ...sora, hasCareer: true },
];
const received: CareerTrade = {
  id: "trade-1",
  friend: sora,
  isIncoming: true,
  givesId: "ST1-03",
  receivesId: "ST2-03",
  createdAt: 0,
  expiresAt: Date.now() + 86_400_000,
};
const sent: CareerTrade = { ...received, id: "trade-2", isIncoming: false };
const options = { gives: { "ST1-03": 1, "ST1-11": 1 }, receives: { "ST2-03": 1, "ST2-04": 2, "ST2-11": 1 } };

type RenderParams = {
  code?: string;
  saved?: CareerProfile;
  trades?: Partial<CareerTrades>;
  answers?: Response[];
  presence?: Partial<Pick<SocialConnection, "connected" | "friends">>;
};

function renderFriends({ code, saved = profile, trades, answers = [], presence }: RenderParams = {}) {
  const loaded: CareerTrades = { friends, trades: [], tradesLeft: 5, ...trades };
  const fetcher = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async (url, init) => {
    if (init?.method === "POST") {
      return Response.json({ state, trades: { ...loaded, trades: [] } });
    }
    return url.includes("/trades/friends/") ? Response.json(options) : (answers.shift() ?? Response.json(loaded));
  });
  vi.stubGlobal("fetch", fetcher);
  const onNavigate = vi.fn<(route: CareerRoute) => void>();
  const onFriendGame = vi.fn<(game: CareerFriendGame) => void>();
  const onNotice = vi.fn<(notice: unknown) => void>();
  const run: RunCareerAction = (action) => action();
  const social: SocialConnection = {
    connected: true,
    friends: [{ ...sora, status: "online" }],
    invites: [],
    revision: 0,
    dismissNotice: () => {},
    invite: () => {},
    answer: () => {},
    refresh: () => {},
    ...presence,
  };
  render(
    <I18nProvider>
      <SocialContext.Provider value={social}>
        <CareerFriends
          code={code}
          profile={saved}
          busy={false}
          run={run}
          onNotice={onNotice}
          onNavigate={onNavigate}
          onFriendGame={onFriendGame}
        />
      </SocialContext.Provider>
    </I18nProvider>,
  );
  const listPosts = () =>
    fetcher.mock.calls
      .filter(([, init]) => init?.method === "POST")
      .map(([url, init]) => ({ url: url.slice(url.indexOf("/career")), body: JSON.parse(String(init?.body)) }));
  return { onNavigate, onFriendGame, onNotice, listPosts };
}

const openTrades = () => fireEvent.click(screen.getByRole("button", { name: /^Trades/ }));

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe("a battle with a friend", () => {
  it("creates a room with the Journey deck in use, also for one friend who is online", async () => {
    const { onFriendGame } = renderFriends();
    expect(screen.getByText(/^Win: 200 Bits\. Loss or draw: 50 Bits/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Create Room" }));
    expect(onFriendGame).toHaveBeenLastCalledWith({ deckId: "first" });
    fireEvent.click(await screen.findByRole("button", { name: /Sora/ }));
    expect(onFriendGame).toHaveBeenLastCalledWith({ deckId: "first", friend: { ...sora, hasCareer: true } });
  });

  it("lists every friend, with the reason why a battle is not possible", async () => {
    const mimi = { ...sora, accountId: "mimi", displayName: "Mimi", hasCareer: true };
    renderFriends({ trades: { friends: [...friends, mimi] } });
    const online = within(await screen.findByRole("region", { name: "Invite an online friend" }));
    expect(online.getAllByRole("button").map(({ textContent }) => textContent)).toEqual([
      expect.stringContaining("Online"),
    ]);
    const offline = within(screen.getByRole("region", { name: "Offline" }));
    expect(offline.getByText("Mimi")).toBeTruthy();
    expect(offline.getByText("You can invite them when they come online.")).toBeTruthy();
    const newcomers = within(screen.getByRole("region", { name: "Not in Career" }));
    expect(newcomers.getByText("Joe")).toBeTruthy();
    expect(newcomers.getByText(/^They have not started Career Mode yet/)).toBeTruthy();
    expect(newcomers.queryByRole("button")).toBeNull();
  });

  it("does not call a friend offline before the connection is ready", async () => {
    renderFriends({ presence: { connected: false, friends: [] } });
    expect(await screen.findByText("Checking who is online…")).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Offline" })).toBeNull();
  });

  it("suggests a room code when nobody is online, and a new friend when the list is empty", async () => {
    renderFriends({ presence: { friends: [] } });
    expect(await screen.findByText("No friend is online now. Create a room and send the code.")).toBeTruthy();
    cleanup();
    renderFriends({ trades: { friends: [] } });
    expect((await screen.findByRole("link", { name: "Add friend" })).getAttribute("href")).toBe("/friends");
  });

  it("fills in the code of an invite, and joins only with a complete code", () => {
    const { onFriendGame } = renderFriends({ code: "abc234" });
    const field = screen.getByLabelText<HTMLInputElement>("Enter room code");
    const join = screen.getByRole<HTMLButtonElement>("button", { name: "Join Room" });
    expect(field.value).toBe("ABC234");
    fireEvent.change(field, { target: { value: "ab-c2" } });
    expect(field.value).toBe("ABC2");
    expect(join.disabled).toBe(true);
    fireEvent.change(field, { target: { value: "new 234" } });
    fireEvent.click(join);
    expect(onFriendGame).toHaveBeenCalledExactlyOnceWith({ deckId: "first", roomCode: "NEW234" });
  });

  it("sends a player without a playable deck to the decks page", () => {
    const saved = { ...profile, collection: { ...profile.collection, decks: [{ ...deck, mainDeck: [] }] } };
    const { onNavigate } = renderFriends({ saved });
    expect(screen.queryByRole("button", { name: "Create Room" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Your decks" }));
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith({ section: "decks" });
  });
});

describe("card trades", () => {
  it("shuts the cards of another value, says why, and sends an even offer", async () => {
    const { listPosts, onNotice } = renderFriends();
    openTrades();
    const partner = await screen.findByRole<HTMLButtonElement>("button", { name: /Joe.*Not in Career/ });
    expect(partner.disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: /Sora/ }));
    const form = within(await screen.findByRole("dialog", { name: "Trade with Sora" }));
    const listCards = () =>
      form
        .getAllByRole<HTMLInputElement>("radio")
        .filter((card) => !card.matches(":disabled"))
        .map(({ value }) => value);
    await waitFor(() => expect(listCards()).toEqual(["ST1-11", "ST1-03"]));
    fireEvent.click(form.getByRole("radio", { name: /ST1-03/ }));
    fireEvent.click(form.getByRole("button", { name: "Choose the other card" }));
    expect(listCards()).toEqual(["ST2-03"]);
    expect(form.getByText(/is worth .* Data\. The other card must be worth the same\./)).toBeTruthy();
    const refused = within(form.getByRole("group", { name: /^Not an even trade/ }));
    expect(refused.getAllByRole<HTMLInputElement>("radio").map(({ value }) => value)).toContain("ST2-11");
    expect(document.activeElement).toBe(form.getByRole("button", { name: /You receive/, pressed: true }));
    expect(form.getByRole<HTMLButtonElement>("button", { name: "Send offer" }).disabled).toBe(true);
    fireEvent.click(form.getByRole("radio", { name: /ST2-03/ }));
    expect(form.getByText(/^Fair trade/)).toBeTruthy();
    fireEvent.click(form.getByRole("button", { name: "Send offer" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(listPosts()).toEqual([
      { url: "/career/trades", body: { friendId: "sora", givesId: "ST1-03", receivesId: "ST2-03" } },
    ]);
    expect(onNotice).toHaveBeenCalledExactlyOnceWith("Offer sent to Sora.");
  });

  it("shows how many copies the player has, and finds missing cards and cards for the decks", async () => {
    const cards = { ...profile.collection.cards, "ST2-03": 2, "ST2-11": 2 };
    const decks = [deck, { ...deck, id: "blue", mainDeck: ["ST2-11"], eggDeck: [] }];
    renderFriends({ saved: { ...profile, collection: { ...profile.collection, cards, decks } } });
    openTrades();
    fireEvent.click(await screen.findByRole("button", { name: /Sora/ }));
    const form = within(await screen.findByRole("dialog", { name: "Trade with Sora" }));
    const listCards = () => form.getAllByRole<HTMLInputElement>("radio").map(({ value }) => value);
    expect((await form.findByRole("radio", { name: /ST1-03/ })).closest("label")!.textContent).toContain("You have");
    expect(form.queryByRole("button", { name: "Missing" })).toBeNull();
    fireEvent.click(form.getByRole("button", { name: /You receive/ }));
    expect(form.getByRole("radio", { name: /ST2-04.*You don't have it/ })).toBeTruthy();
    expect(form.getByRole("radio", { name: /ST2-03.*You have 2/ })).toBeTruthy();
    fireEvent.click(form.getByRole("button", { name: "Missing" }));
    expect(listCards()).toEqual(["ST2-04"]);
    fireEvent.click(form.getByRole("button", { name: "For your decks" }));
    expect(listCards()).toEqual(["ST2-11"]);
    fireEvent.click(form.getByRole("button", { name: "For your decks" }));
    expect(listCards()).toHaveLength(3);
  });

  it("opens on a waiting offer and asks before it accepts", async () => {
    const { listPosts, onNotice } = renderFriends({ trades: { trades: [received, sent] } });
    const accept = await screen.findByRole("button", { name: "Accept · Sora" });
    fireEvent.click(accept);
    const question = () => within(screen.getByRole("dialog", { name: "Trade with Sora" }));
    expect(
      question().getByText(/You give .*\(ST1-03\) and receive .*\(ST2-03\)\. This can't be undone\./),
    ).toBeTruthy();
    expect(question().getByRole("button", { name: "Trade" }).matches("[data-main]")).toBe(true);
    expect(findPadDefault(question().getAllByRole("button"))).toBe(question().getByRole("button", { name: "Cancel" }));
    fireEvent.click(question().getByRole("button", { name: "Cancel" }));
    expect(listPosts()).toEqual([]);
    fireEvent.click(accept);
    fireEvent.click(question().getByRole("button", { name: "Trade" }));
    await screen.findByText("No offers right now.");
    expect(listPosts()).toEqual([{ url: "/career/trades/trade-1/accept", body: {} }]);
    expect(onNotice).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("(ST2-03)"));
  });

  it.each([
    ["Decline · Sora", "/career/trades/trade-1/decline"],
    ["Cancel offer · Sora", "/career/trades/trade-2/cancel"],
  ])("closes an offer in one tap with %s", async (name, url) => {
    const { listPosts } = renderFriends({ trades: { trades: [received, sent] } });
    fireEvent.click(await screen.findByRole("button", { name }));
    await waitFor(() => expect(listPosts()).toEqual([{ url, body: {} }]));
  });

  it("keeps the offers readable but shut when no trade is left", async () => {
    renderFriends({ trades: { trades: [received], tradesLeft: 0 } });
    expect((await screen.findByRole<HTMLButtonElement>("button", { name: "Accept · Sora" })).disabled).toBe(true);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Sora" }).disabled).toBe(true);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Decline · Sora" }).disabled).toBe(false);
  });

  it("links to the friends page of the site when the list is empty", async () => {
    renderFriends({ trades: { friends: [] } });
    openTrades();
    expect((await screen.findByRole("link", { name: "Add friend" })).getAttribute("href")).toBe("/friends");
  });

  it("offers a retry when the trades did not load", async () => {
    renderFriends({ answers: [new Response("{}", { status: 500 })] });
    openTrades();
    await screen.findByText("Could not load your friends. Check your connection and try again.");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("No offers right now.")).toBeTruthy();
  });
});
