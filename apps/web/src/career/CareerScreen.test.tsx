import { getCardDefinition } from "@aegis/shared/cards/registry";
import type { CareerProfile, CareerState } from "@aegis/shared/career/CareerContracts";
import { careerBackDimension } from "@aegis/shared/career/careerBackDimension";
import { careerRegions } from "@aegis/shared/career/careerRegions";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import type { CareerTrades } from "@aegis/shared/career/trades/CareerTradeContracts";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerScreen } from "@/career/CareerScreen";
import { CareerSection } from "@/career/CareerSection";
import { careerGuidePreference } from "@/career/guide/careerGuidePreference";
import { CareerGuideTopic } from "@/career/guide/CareerGuideTopic";
import { Perk } from "@aegis/shared/roguelike/Perk";
import { expandCareerCounts } from "@/career/deckView/expandCareerCounts";
import type { CareerFriendGame } from "@/career/friends/CareerFriendGame";
import { motionPreference } from "@/design/motion/motionPreference";
import { I18nProvider } from "@/i18n/I18nProvider";
import { DEFAULT_PLAYER } from "@/identity";

const profile: CareerProfile = {
  starters: ["agumon"],
  bits: 1250,
  data: 40,
  victories: ["agumon"],
  goals: [],
  collection: { cards: {}, packs: {}, decks: [] },
  missions: [],
  choice: null,
  lastReward: null,
  lastMatch: null,
  challenges: [],
  arenaWins: 0,
  roguelike: null,
};

const noTrades: CareerTrades = { friends: [], trades: [], tradesLeft: 5 };

const state: CareerState = {
  profile,
};

const { AGUMON } = CareerStarter;
const deck = {
  id: "first",
  name: "First deck",
  mainDeck: expandCareerCounts(AGUMON.main),
  eggDeck: expandCareerCounts(AGUMON.eggs),
  updatedAt: 0,
};
const collection = {
  cards: Object.fromEntries([...AGUMON.main, ...AGUMON.eggs]),
  packs: {},
  decks: [deck],
};
const ready: CareerState = { ...state, profile: { ...profile, collection } };
const completed = {
  ...profile,
  victories: [...careerRegions, ...careerBackDimension].flatMap(({ foes }) => foes.map(({ id }) => id)),
};
const unlocked: CareerState = { ...ready, profile: { ...completed, collection } };
type RenderParams = { route: CareerRoute; signedIn?: boolean; saved?: CareerState; onAccountRetry?: () => void };

function renderCareer({ route, signedIn = true, saved = state, onAccountRetry }: RenderParams) {
  vi.stubGlobal(
    "fetch",
    vi.fn<(url: string) => Promise<Response>>(async (url) => {
      const body = String(url).endsWith("/career/trades") ? noTrades : saved;
      return new Response(JSON.stringify(body), { status: 200 });
    }),
  );
  const onExit = vi.fn<() => void>();
  const onNavigate = vi.fn<(next: CareerRoute) => void>();
  const onSignIn = vi.fn<() => void>();
  const onFight = vi.fn<(fight: { foeId: string; deckId: string }) => void>();
  const onFriendGame = vi.fn<(game: CareerFriendGame) => void>();
  const onArena = vi.fn<(deckId: string) => void>();
  render(
    <I18nProvider>
      <CareerScreen
        route={route}
        signedIn={signedIn}
        site={{ player: { ...DEFAULT_PLAYER, name: "Player" }, onOpenFeedback: () => {} }}
        accountDecks={[]}
        onExit={onExit}
        onNavigate={onNavigate}
        onSignIn={onSignIn}
        onAccountRetry={onAccountRetry}
        onFight={onFight}
        onFriendGame={onFriendGame}
        onArena={onArena}
      />
    </I18nProvider>,
  );
  return { onExit, onNavigate, onSignIn, onFight, onFriendGame, onArena };
}

beforeEach(() => {
  for (const { value: topic } of Object.values(CareerGuideTopic)) {
    careerGuidePreference.markShown(topic);
  }
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the Career Mode HUD", () => {
  it("shows the player, the Bits and the Data at home, and leaves the mode through the pause menu", async () => {
    const { onExit } = renderCareer({ route: { section: CareerSection.CITY.value } });
    const hud = within(screen.getByRole("banner"));
    expect(await hud.findByText("1,250")).toBeTruthy();
    expect(hud.getByText("Player")).toBeTruthy();
    expect(hud.getByText("40")).toBeTruthy();
    expect(hud.queryByRole("button", { name: "City" })).toBeNull();
    fireEvent.click(hud.getByRole("button", { name: /^Pause/ }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Exit" }));
    expect(onExit).toHaveBeenCalledOnce();
  });

  it("keeps the deck draft if the player cancels Exit in the pause menu", async () => {
    const { onExit } = renderCareer({ route: { section: CareerSection.DECKS.value, id: "new" }, saved: ready });
    const addCard = () => document.querySelector<HTMLButtonElement>('[data-pool-card="ST1-03"] button');
    await waitFor(() => expect(addCard()).toBeTruthy());
    fireEvent.click(addCard()!);
    await screen.findByText("Unsaved changes");
    function requestExit() {
      fireEvent.click(screen.getByRole("button", { name: /^Pause/ }));
      fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Exit" }));
      expect(screen.getAllByRole("dialog")).toHaveLength(1);
      return within(screen.getByRole("dialog", { name: "Unsaved changes" }));
    }
    fireEvent.click(requestExit().getByRole("button", { name: "Cancel" }));
    expect(onExit).not.toHaveBeenCalled();
    expect(screen.getByText("Unsaved changes")).toBeTruthy();
    fireEvent.click(requestExit().getByRole("button", { name: "Discard" }));
    expect(onExit).toHaveBeenCalledOnce();
  });

  it.each(Object.values(CareerSection).map(({ value }) => value))(
    "gives the %s page one main heading",
    async (section) => {
      renderCareer({ route: { section } });
      await within(screen.getByRole("banner")).findByText("1,250");
      expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    },
  );

  it.each([
    CareerSection.JOURNEY.value,
    CareerSection.SHOP.value,
    CareerSection.BOOSTERS.value,
    CareerSection.CARDS.value,
    CareerSection.DECKS.value,
    CareerSection.FRIENDS.value,
    CareerSection.LAB.value,
  ])("goes home with the back arrow from %s", async (section) => {
    const { onNavigate } = renderCareer({ route: { section }, saved: ready });
    const hud = within(await screen.findByRole("banner"));
    await hud.findByText("1,250");
    expect(hud.queryByRole("button", { name: "Back" })).toBeNull();
    fireEvent.click(hud.getByRole("button", { name: "City" }));
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith({ section: CareerSection.CITY.value });
  });

  it.each([
    [
      { section: CareerSection.FIGHT.value, id: "palmon" },
      { section: CareerSection.JOURNEY.value, id: "native-forest" },
    ],
    [{ section: CareerSection.DECKS.value, id: "first" }, { section: CareerSection.DECKS.value }],
  ])("goes up one level from %o, with home one tap away", async (route, parent) => {
    const { onNavigate } = renderCareer({ route, saved: ready });
    const hud = within(await screen.findByRole("banner"));
    fireEvent.click(await hud.findByRole("button", { name: "Back" }));
    expect(onNavigate).toHaveBeenLastCalledWith(parent);
    fireEvent.click(hud.getByRole("button", { name: "City" }));
    expect(onNavigate).toHaveBeenLastCalledWith({ section: CareerSection.CITY.value });
  });

  it("offers a retry instead of a sign-in when the account did not load", () => {
    const onAccountRetry = vi.fn<() => void>();
    renderCareer({ route: { section: CareerSection.SHOP.value }, signedIn: false, onAccountRetry });
    expect(screen.queryByRole("button", { name: "Sign in" })).toBeNull();
    expect(screen.getByText("Could not load Career. Check connection and retry.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onAccountRetry).toHaveBeenCalledOnce();
  });

  it("welcomes a guest and asks for a sign-in", () => {
    const { onSignIn } = renderCareer({ route: { section: CareerSection.CITY.value }, signedIn: false });
    expect(screen.getByRole("region", { name: "Jijimon" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(onSignIn).toHaveBeenCalledOnce();
  });
});

describe("home", () => {
  it("hides the menus during a stroll and brings them back with Escape", async () => {
    renderCareer({ route: { section: CareerSection.CITY.value }, saved: ready });
    fireEvent.click(await screen.findByRole("button", { name: "Stroll" }));
    const back = await screen.findByRole("button", { name: "Back" });
    expect(document.activeElement).toBe(back);
    expect(screen.queryByRole("navigation", { name: "Career Mode" })).toBeNull();
    fireEvent.keyDown(back, { key: "Escape" });
    expect(await screen.findByRole("navigation", { name: "Career Mode" })).toBeTruthy();
  });

  it("opens fight prep against the next rival from the largest tile", async () => {
    const { onNavigate } = renderCareer({ route: { section: CareerSection.CITY.value } });
    fireEvent.click(await screen.findByRole("button", { name: /^Journey.*Fight Greymon/ }));
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith({ section: CareerSection.FIGHT.value, id: "greymon" });
  });

  it("offers the Arena from the start, beside the Journey after the first boss, and alone after the last rival", async () => {
    const { onNavigate } = renderCareer({ route: { section: CareerSection.CITY.value } });
    fireEvent.click(await screen.findByRole("button", { name: "Arena" }));
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith({ section: "roguelike", id: undefined });
    cleanup();
    renderCareer({
      route: { section: CareerSection.CITY.value },
      saved: { ...ready, profile: { ...ready.profile!, victories: ["agumon", "palmon", "greymon"] } },
    });
    expect(await screen.findByRole("button", { name: /Enter the Arena/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Journey.*Fight Drimogemon/ })).toBeTruthy();
    cleanup();
    renderCareer({ route: { section: CareerSection.CITY.value }, saved: unlocked });
    expect(await screen.findByRole("button", { name: /Enter the Arena/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Journey" })).toBeTruthy();
  });

  it("opens the friends page as soon as the Career started", async () => {
    const { onNavigate } = renderCareer({ route: { section: CareerSection.CITY.value } });
    fireEvent.click(await screen.findByRole("button", { name: "Friends" }));
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith({ section: CareerSection.FRIENDS.value });
  });

  it("opens the trail from the stage tab", async () => {
    const { onNavigate } = renderCareer({ route: { section: CareerSection.CITY.value } });
    fireEvent.click(await screen.findByRole("button", { name: /Native Forest/ }));
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith({ section: CareerSection.JOURNEY.value, id: undefined });
  });

  it("tells who opens the lab when the player taps it early", async () => {
    const { onNavigate } = renderCareer({ route: { section: CareerSection.CITY.value } });
    fireEvent.click(await screen.findByRole("button", { name: /^Lab/ }));
    expect(screen.getByRole("status").textContent).toMatch(
      /^Lab: beat Drimogemon \(2-1\) or win \d+ more in the Arena$/,
    );
    expect(onNavigate).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("counts the unopened boosters", async () => {
    const packs = { "BT-01": 2, "BT-02": 1 };
    const saved = { ...ready, profile: { ...completed, collection: { ...collection, packs } } };
    renderCareer({ route: { section: CareerSection.CITY.value }, saved });
    expect(await screen.findByRole("button", { name: /^Boosters\s*3$/ })).toBeTruthy();
  });

  it("features a card of the deck in use, and lets the player change it", async () => {
    renderCareer({ route: { section: CareerSection.CITY.value }, saved: ready });
    fireEvent.click(await screen.findByRole("button", { name: /^Pick a card/ }));
    const cards = within(screen.getByRole("dialog")).getAllByRole("button", { pressed: false });
    const name = cards.at(-2)!.getAttribute("aria-label")!;
    fireEvent.click(cards.at(-2)!);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: `Pick a card: ${name}` })).toBeTruthy();
  });
});

describe("the journey without a 3D scene", () => {
  it("opens fight prep for the next rival, and offers a rematch with a beaten one", async () => {
    const { onNavigate } = renderCareer({ route: { section: CareerSection.JOURNEY.value } });
    const panel = within(await screen.findByRole("region", { name: "Regions" }));
    const rivals = within(panel.getByRole("list", { name: "Rivals" })).getAllByRole("button");
    expect(rivals).toHaveLength(careerRegions[0]!.foes.length);
    expect(rivals.at(-1)!.textContent).toContain("Next");
    fireEvent.click(panel.getByRole("button", { name: "Fight Greymon" }));
    expect(onNavigate).toHaveBeenLastCalledWith({ section: CareerSection.FIGHT.value, id: "greymon" });
    fireEvent.click(rivals[0]!);
    expect(rivals[0]!.getAttribute("aria-current")).toBe("true");
    fireEvent.click(panel.getByRole("button", { name: "Fight Agumon" }));
    expect(onNavigate).toHaveBeenLastCalledWith({ section: CareerSection.FIGHT.value, id: "agumon" });
  });

  it("steps to the next region, and jumps to any region from the title", async () => {
    renderCareer({ route: { section: CareerSection.JOURNEY.value } });
    const panel = within(await screen.findByRole("region", { name: "Regions" }));
    fireEvent.click(panel.getByRole("button", { name: careerRegions[1]!.name }));
    const title = panel.getByRole("button", { name: new RegExp(`^${careerRegions[1]!.name}`) });
    expect(panel.getByText(/^Beat the Native Forest boss first/)).toBeTruthy();
    expect(panel.queryByRole("button", { name: /^Fight/ })).toBeNull();
    fireEvent.click(title);
    const sheet = within(screen.getByRole("dialog", { name: "Regions" }));
    expect(sheet.getAllByRole("button", { name: /\. / })).toHaveLength(careerRegions.length + 1);
    fireEvent.click(sheet.getByRole("button", { name: /^Native Forest/ }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(panel.getByRole("button", { name: "Fight Greymon" })).toBeTruthy();
  });

  it("opens the Back Dimension after the Journey, one boss at a time", async () => {
    const victories = careerRegions.flatMap(({ foes }) => foes.map(({ id }) => id));
    const saved = { ...ready, profile: { ...ready.profile!, victories } };
    const { onNavigate } = renderCareer({ route: { section: CareerSection.JOURNEY.value }, saved });
    const panel = within(await screen.findByRole("region", { name: "Regions" }));
    const [first, second] = careerBackDimension.map(({ foes }) => foes[0]!);
    const rivals = within(panel.getByRole("list", { name: "Rivals" })).getAllByRole("button");
    expect(rivals).toHaveLength(careerBackDimension.length);
    fireEvent.click(panel.getByRole("button", { name: `Fight ${first!.name}` }));
    expect(onNavigate).toHaveBeenLastCalledWith({ section: CareerSection.FIGHT.value, id: first!.id });
    fireEvent.click(rivals[1]!);
    expect(panel.queryByRole("button", { name: `Fight ${second!.name}` })).toBeNull();
    expect(panel.getByRole("button", { name: `Beat ${first!.name} first.` })).toBeTruthy();
    fireEvent.click(panel.getByRole("button", { name: "Mount Infinity" }));
    expect(panel.getByRole("button", { name: /^Mount Infinity/ })).toBeTruthy();
  });

  it("returns to the next rival from a locked region", async () => {
    renderCareer({ route: { section: CareerSection.JOURNEY.value } });
    const panel = within(await screen.findByRole("region", { name: "Regions" }));
    fireEvent.click(panel.getByRole("button", { name: careerRegions[1]!.name }));
    fireEvent.click(panel.getByRole("button", { name: /^Beat the Native Forest boss first/ }));
    expect(panel.getByRole("button", { name: "Fight Greymon" })).toBeTruthy();
  });
});

describe("fight prep", () => {
  it("explains the perk of a rival and the rule of a boss", async () => {
    const boss = { ...ready, profile: { ...completed, collection } };
    renderCareer({ route: { section: CareerSection.FIGHT.value, id: "greymon" }, saved: boss });
    expect(await screen.findByText("Giants' hour")).toBeTruthy();
    expect(screen.queryByText("Perks of Greymon")).toBeNull();
    cleanup();
    renderCareer({ route: { section: CareerSection.FIGHT.value, id: "meramon" }, saved: boss });
    expect((await screen.findByText("Perks of Meramon")).parentElement!.textContent).toContain("Assault");
    cleanup();
    renderCareer({ route: { section: CareerSection.FIGHT.value, id: "agumon" }, saved: boss });
    await screen.findByRole("button", { name: "Rematch" });
    expect(screen.queryByText("Anomaly for both players")).toBeNull();
  });

  it("opens the rival of the day from the city, with its own rule and prize", async () => {
    const dailyRival = { foeId: "agumon", anomaly: Perk.BRAWL.value, isPaid: false };
    const saved = { ...ready, profile: { ...ready.profile!, dailyRival } };
    const { onNavigate } = renderCareer({ route: { section: CareerSection.CITY.value }, saved });
    fireEvent.click(await screen.findByRole("button", { name: "Rival of the day: Agumon. 1 booster" }));
    const route = { section: CareerSection.FIGHT.value, id: "daily" };
    await waitFor(() => expect(onNavigate).toHaveBeenCalledWith(route));
    cleanup();
    const { onFight } = renderCareer({ route, saved });
    expect(await screen.findByText("Brawl")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Rematch" }));
    expect(onFight).toHaveBeenCalledExactlyOnceWith({ foeId: "agumon", deckId: "first", dailyAnomaly: "brawl" });
    cleanup();
    renderCareer({
      route,
      saved: { ...ready, profile: { ...ready.profile!, dailyRival: { ...dailyRival, isPaid: true } } },
    });
    expect(await screen.findByText("Claimed")).toBeTruthy();
  });

  it("shows the prize of the first win and the bonus, and starts the fight with the deck in use", async () => {
    const { onFight } = renderCareer({ route: { section: CareerSection.FIGHT.value, id: "palmon" }, saved: ready });
    const rival = within(await screen.findByRole("region", { name: "Palmon" }));
    expect(rival.getByText("First win")).toBeTruthy();
    expect(rival.getByText(/^Bonus/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Start fight" }));
    expect(onFight).toHaveBeenCalledExactlyOnceWith({ foeId: "palmon", deckId: "first" });
  });

  it("previews the rematch payout for a completed Journey", async () => {
    const { id, name } = careerBackDimension.at(-1)!.foes[0]!;
    renderCareer({ route: { section: CareerSection.FIGHT.value, id }, saved: unlocked });
    const rival = within(await screen.findByRole("region", { name }));
    expect(rival.getByText("Rematch")).toBeTruthy();
    expect(rival.getByText("1,500 Bits")).toBeTruthy();
    expect(rival.getByText("3,000 Data")).toBeTruthy();
  });

  it("marks the bonus as claimed after the goal", async () => {
    const saved = { ...ready, profile: { ...ready.profile!, goals: ["agumon"] } };
    renderCareer({ route: { section: CareerSection.FIGHT.value, id: "agumon" }, saved });
    const rival = within(await screen.findByRole("region", { name: "Agumon" }));
    expect(rival.getByText("Rematch")).toBeTruthy();
    expect(rival.getByText("Claimed")).toBeTruthy();
  });

  it("changes the deck on the same screen", async () => {
    const { onFight } = renderCareer({ route: { section: CareerSection.FIGHT.value, id: "palmon" }, saved: ready });
    fireEvent.click(await screen.findByRole("button", { name: /^Change deck/ }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Agumon's deck" }));
    fireEvent.click(screen.getByRole("button", { name: "Start fight" }));
    expect(onFight).toHaveBeenCalledExactlyOnceWith({ foeId: "palmon", deckId: "loan:agumon" });
  });

  it("says what is locked instead of offering the fight", async () => {
    const { onNavigate } = renderCareer({
      route: { section: CareerSection.FIGHT.value, id: careerRegions[1]!.foes[0]!.id },
      saved: ready,
    });
    expect(await screen.findByText(/^Beat the Native Forest boss first/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Start fight" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Go to Journey" }));
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith({ section: CareerSection.JOURNEY.value });
  });
});

it("shows the same four possible boosters on first win and bonus, with a larger preview", async () => {
  renderCareer({ route: { section: CareerSection.FIGHT.value, id: "palmon" }, saved: ready });
  const packs = await screen.findAllByRole("button", { name: /Possible boosters/ });
  expect(packs).toHaveLength(2);
  expect(packs[0]!.querySelectorAll(".career-pack-covers img")).toHaveLength(4);
  fireEvent.click(packs[1]!);
  const preview = within(screen.getByRole("dialog", { name: "Possible boosters" }));
  expect(preview.getByText("BT5")).toBeTruthy();
  expect(preview.queryByText("BT6")).toBeNull();
});

describe("a starter box", () => {
  it("shows every copy of the starter and returns to the city", async () => {
    vi.spyOn(motionPreference, "useReduced").mockReturnValue(true);
    const starter = CareerStarter.GABUMON;
    const cards = Object.fromEntries(starter.main);
    const saved = {
      ...state,
      profile: { ...completed, starters: [starter.value], collection: { ...collection, cards } },
    };
    const route = { section: CareerSection.STARTER.value, id: starter.productId };
    const { onNavigate } = renderCareer({ route, saved });
    const repeatedCard = await screen.findByRole("button", { name: /ST2-12/ });
    expect(repeatedCard.closest("li")?.textContent).toBe("×4");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(onNavigate).toHaveBeenCalledWith({ section: CareerSection.CITY.value }));
  });

  it("replays an owned starter on its own page and shows the shop for unowned boxes", async () => {
    renderCareer({ route: { section: CareerSection.STARTER.value, id: "ST1" }, saved: unlocked });
    expect(await screen.findByRole("heading", { name: /Gaia Red/ })).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByRole("button", { name: "Starter decks" })).toBeNull();
    cleanup();
    renderCareer({ route: { section: CareerSection.STARTER.value, id: "ST2" }, saved: unlocked });
    expect(await screen.findByRole("button", { name: "Starter decks" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Open deck" })).toBeNull();
  });
});

describe("the shop as a place", () => {
  it("keeps the purchase notice outside the controls and out of the booster details", async () => {
    renderCareer({ route: { section: CareerSection.SHOP.value } });
    const shop = within(await screen.findByRole("region", { name: "Shop" }));
    fireEvent.click(shop.getAllByRole("button", { pressed: false })[0]!);
    fireEvent.click(screen.getByRole("button", { name: "One more" }));
    fireEvent.click(screen.getByRole("button", { name: /^Buy.*1,000/ }));
    const toast = await screen.findByText("2 boosters bought.");
    expect(toast.closest(".career-notice-slot")?.hasAttribute("data-floating")).toBe(true);
    expect(toast.closest(".career-buy")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Details" }));
    const details = within(screen.getByRole("dialog"));
    expect(details.queryByText("2 boosters bought.")).toBeNull();
    expect(details.getAllByRole("listitem").length).toBeGreaterThan(1);
    fireEvent.click(details.getByRole("button", { name: "Odds" }));
    expect(details.getByText("Per booster")).toBeTruthy();
    fireEvent.click(details.getByRole("button", { name: "Cards" }));
    expect(details.getByRole("combobox", { name: "Sort" })).toBeTruthy();
  });

  it("opens a buy sheet for the booster the player taps, and closes it again", async () => {
    renderCareer({ route: { section: CareerSection.SHOP.value } });
    const shop = within(await screen.findByRole("region", { name: "Shop" }));
    const pack = shop.getAllByRole("button", { pressed: false })[0]!;
    fireEvent.click(pack);
    const sheet = screen.getByRole("region", { name: pack.querySelector("strong")!.textContent! });
    expect(document.activeElement).toBe(sheet);
    fireEvent.click(within(sheet).getByRole("button", { name: "One more" }));
    expect(within(sheet).getByRole("button", { name: /^Buy.*1,000/ })).toBeTruthy();
    fireEvent.click(within(sheet).getByRole("button", { name: "Close" }));
    expect(pack.getAttribute("aria-pressed")).toBe("false");
  });

  it("sums up the locked boosters in one line", async () => {
    renderCareer({ route: { section: CareerSection.SHOP.value } });
    const shop = within(await screen.findByRole("region", { name: "Shop" }));
    expect(shop.getAllByText(/^Next: clear /)).toHaveLength(1);
  });

  it("sells the starter decks from the second tab", async () => {
    renderCareer({ route: { section: CareerSection.SHOP.value } });
    const shop = within(await screen.findByRole("region", { name: "Shop" }));
    fireEvent.click(shop.getByRole("button", { name: "Starter decks" }));
    expect(shop.getByText("Owned")).toBeTruthy();
    expect(shop.getByText("ST-6")).toBeTruthy();
    expect(shop.queryByRole("button", { name: /Deck list.*Gallantmon/ })).toBeNull();
  });

  it("lists the newest available starters first and previews their real cards", async () => {
    const victories = careerRegions[0]!.foes.map(({ id }) => id);
    renderCareer({
      route: { section: CareerSection.SHOP.value },
      saved: { ...state, profile: { ...profile, victories } },
    });
    const shop = within(await screen.findByRole("region", { name: "Shop" }));
    fireEvent.click(shop.getByRole("button", { name: "Starter decks" }));
    expect(shop.getAllByText(/^ST-\d+$/)[0]?.textContent).toBe("ST-8");
    expect(shop.queryByRole("button", { name: /Deck list.*Ultimate Ancient Dragon/ })).toBeNull();
    fireEvent.click(shop.getByRole("button", { name: /Deck list.*UlforceVeedramon/ }));
    expect(screen.getByRole("dialog", { name: "UlforceVeedramon" })).toBeTruthy();
  });

  it("opens on the sealed boosters when the player comes for them", async () => {
    const packs = { "BT-01": 2 };
    const saved = { ...ready, profile: { ...profile, collection: { ...collection, packs } } };
    renderCareer({ route: { section: CareerSection.BOOSTERS.value }, saved });
    expect(await screen.findByRole("button", { name: /^Open 2/ })).toBeTruthy();
  });

  it("opens the chosen packs and shows the cards obtained", async () => {
    const saved = { ...ready, profile: { ...profile, collection: { ...collection, packs: { BT4: 2 } } } };
    renderCareer({ route: { section: CareerSection.BOOSTERS.value }, saved });
    const open = await screen.findByRole("button", { name: /^Open 2/ });
    const pack = [getCardDefinition("BT4-001")!];
    const next = {
      ...saved,
      profile: { ...profile, collection: { ...collection, cards: { "BT4-001": 2 }, packs: { BT4: 0 } } },
    };
    vi.mocked(fetch).mockResolvedValueOnce(new Response(JSON.stringify({ state: next, packs: [pack, pack] })));
    fireEvent.click(open);
    expect(await screen.findByRole("heading", { name: "Cards obtained" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /BT4-001, .*New card, ×2$/ })).toBeTruthy();
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining("/packs/open"),
      expect.objectContaining({ body: JSON.stringify({ productId: "BT4", amount: 2 }) }),
    );
  });
});

describe("the card album", () => {
  it("searches by name and opens a card", async () => {
    const { onNavigate } = renderCareer({ route: { section: CareerSection.CARDS.value } });
    const album = within(await screen.findByRole("region", { name: "My cards" }));
    fireEvent.click(album.getByRole("button", { name: "All" }));
    const all = album.getAllByRole("listitem").length;
    fireEvent.click(album.getByRole("button", { name: "Name or code" }));
    fireEvent.change(album.getByRole("searchbox", { name: "Name or code" }), { target: { value: "Greymon" } });
    const found = album.getAllByRole("listitem");
    expect(found.length).toBeLessThan(all);
    fireEvent.click(album.getByRole("button", { name: "Decks" }));
    expect(onNavigate).toHaveBeenCalledWith({ section: CareerSection.DECKS.value });
    fireEvent.click(within(found[0]!).getByRole("button"));
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});

describe("the laboratory as a place", () => {
  it("reviews exact quantities and alternate art separately before submitting a dismantle", async () => {
    const lab = {
      ...profile,
      victories: ["drimogemon"],
      collection: { ...collection, cards: { ...collection.cards, "BT4-011": 5 }, alternateArts: { "BT4-011_P1": 2 } },
    };
    renderCareer({ route: { section: CareerSection.LAB.value }, saved: { ...state, profile: lab } });
    fireEvent.click(await screen.findByRole("button", { name: "Take apart" }));
    expect(screen.getByText(/Standard art returns 50%/)).toBeTruthy();
    expect(screen.queryByRole("group", { name: /ST1-02$/ })).toBeNull();
    const normal = within(screen.getByRole("group", { name: /BT4-011$/ }));
    fireEvent.click(normal.getByRole("button", { name: "One more" }));
    fireEvent.click(screen.getByRole("button", { name: "Alternate art" }));
    expect(screen.queryByRole("group", { name: /BT4-011$/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Name or code" }));
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "bt4-011_p1" } });
    const alternate = within(screen.getByRole("group", { name: /BT4-011_P1$/ }));
    const plus = alternate.getByRole("button", { name: "One more" });
    fireEvent.click(plus);
    fireEvent.click(plus);
    expect(plus.hasAttribute("disabled")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: /^Review \(3\)/ }));
    const review = within(screen.getByRole("dialog"));
    expect(review.getByText(/Gain 200 Data/)).toBeTruthy();
    expect(review.getByText("Remaining: 0")).toBeTruthy();
    fireEvent.click(
      within(review.getByRole("group", { name: /BT4-011_P1$/ })).getByRole("button", { name: "One fewer" }),
    );
    expect(review.getByText(/Gain 120 Data/)).toBeTruthy();
    fireEvent.click(review.getByRole("button", { name: "Cancel" }));
    expect(vi.mocked(fetch)).not.toHaveBeenCalledWith(expect.stringContaining("/cards/dismantle"), expect.anything());
    fireEvent.click(screen.getByRole("button", { name: /^Review \(2\)/ }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Take apart (2)" }));
    await waitFor(() =>
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining("/career/cards/dismantle"),
        expect.objectContaining({
          body: JSON.stringify({
            cards: { "BT4-011": 1, "BT4-011_P1": 1 },
            expectedOwned: { "BT4-011": 3, "BT4-011_P1": 2 },
          }),
        }),
      ),
    );
    expect(await screen.findByText("Gained 120 Data.")).toBeTruthy();
  });

  it("selects spare normals in bulk and leaves the last alternate for manual selection", async () => {
    const lab = {
      ...profile,
      victories: ["drimogemon"],
      collection: { ...collection, cards: { ...collection.cards, "BT4-011": 6 }, alternateArts: { "BT4-011_P1": 1 } },
    };
    renderCareer({ route: { section: CareerSection.LAB.value }, saved: { ...state, profile: lab } });
    fireEvent.click(await screen.findByRole("button", { name: "Take apart" }));
    fireEvent.click(screen.getByRole("button", { name: "Batch" }));
    const batch = within(screen.getByRole("dialog"));
    fireEvent.click(batch.getByRole("checkbox", { name: /^Extras/ }));
    fireEvent.click(batch.getByRole("button", { name: /^Review \(2\)/ }));
    const review = within(screen.getByRole("dialog"));
    expect(review.getByText(/Gain 80 Data/)).toBeTruthy();
    expect(review.queryByRole("group", { name: /_P1$/ })).toBeNull();
    expect(review.getByText("Remaining: 3")).toBeTruthy();
  });

  it("updates Missing after crafting while keeping only the current selection visible", async () => {
    const lab = { ...profile, victories: ["drimogemon"], data: 800 };
    renderCareer({ route: { section: CareerSection.LAB.value }, saved: { ...state, profile: lab } });
    fireEvent.click(await screen.findByRole("button", { name: "Name or code" }));
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "P-00" } });
    fireEvent.click(screen.getByRole("button", { name: "Filters" }));
    fireEvent.click(screen.getByRole("button", { name: "Missing" }));
    fireEvent.click(screen.getByRole("button", { name: "Show 9 cards" }));
    const promo = document.querySelector<HTMLInputElement>('input[type="radio"][value="P-001"]')!;
    fireEvent.click(promo);
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ...state,
          profile: { ...lab, data: 600, collection: { ...lab.collection, cards: { "P-001": 1 } } },
        }),
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: "Create: 200 Data" }));
    await screen.findByText("×1");
    expect(screen.getByRole("radio", { checked: true })).toBe(promo);
    fireEvent.click(screen.getAllByRole("radio", { checked: false })[0]!);
    expect(document.body.contains(promo)).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Filters (1)" }));
    expect(screen.getByRole("button", { name: "Show 8 cards" })).toBeTruthy();
  });

  it("keeps a crafted promo selected in the same search through its final copy", async () => {
    const lab = { ...profile, victories: ["drimogemon"], data: 800 };
    renderCareer({ route: { section: CareerSection.LAB.value }, saved: { ...state, profile: lab } });
    fireEvent.click(await screen.findByRole("button", { name: "Name or code" }));
    const field = screen.getByRole("searchbox");
    fireEvent.change(field, { target: { value: "P-001" } });
    const selected = screen.getByRole("radio", { checked: true });
    const more = screen.getByRole("button", { name: "One more" });
    fireEvent.click(more);
    const next = (copies: number) =>
      new Response(
        JSON.stringify({
          ...state,
          profile: { ...lab, data: 800 - copies * 200, collection: { ...lab.collection, cards: { "P-001": copies } } },
        }),
      );
    vi.mocked(fetch).mockResolvedValueOnce(next(2));
    fireEvent.click(screen.getByRole("button", { name: "Create: 400 Data" }));
    expect(await screen.findByText("×2")).toBeTruthy();
    expect(screen.getByRole("radio", { checked: true })).toBe(selected);
    expect(screen.getByRole("searchbox")).toBe(field);
    fireEvent.click(more);
    expect(more.hasAttribute("disabled")).toBe(true);
    vi.mocked(fetch).mockResolvedValueOnce(next(4));
    fireEvent.click(screen.getByRole("button", { name: "Create: 400 Data" }));
    expect(await screen.findByText("×4")).toBeTruthy();
    expect(screen.getByRole("radio", { checked: true })).toBe(selected);
    expect(screen.getByRole("button", { name: "Copy limit reached" }).hasAttribute("disabled")).toBe(true);
  });

  it("leads from the locked lab to the rival who opens it", async () => {
    const { onNavigate } = renderCareer({ route: { section: CareerSection.LAB.value } });
    expect(await screen.findByText(/^Beat \w+ · \d-\d /)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Go to Journey" }));
    expect(onNavigate.mock.calls[0]![0].section).toBe(CareerSection.JOURNEY.value);
    expect(document.querySelector(".career-desk__window")).toBeNull();
  });
});
