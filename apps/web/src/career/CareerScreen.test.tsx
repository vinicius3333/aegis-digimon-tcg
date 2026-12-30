import type { CareerProfile, CareerState } from "@aegis/shared/career/CareerContracts";
import { careerBackDimension } from "@aegis/shared/career/careerBackDimension";
import { careerRegions } from "@aegis/shared/career/careerRegions";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import type { CareerTrades } from "@aegis/shared/career/trades/CareerTradeContracts";
import { getCareerStarterMain } from "@aegis/shared/career/getCareerStarterMain";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerScreen } from "@/career/CareerScreen";
import { CareerSection } from "@/career/CareerSection";
import { expandCareerCounts } from "@/career/deckView/expandCareerCounts";
import type { CareerFriendGame } from "@/career/friends/CareerFriendGame";
import type { CareerLeagueGame } from "@/career/league/CareerLeagueGame";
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
  mergedSeason: null,
  lastReward: null,
  lastMatch: null,
  challenges: [],
};

const noTrades: CareerTrades = { friends: [], trades: [], tradesLeft: 5 };

const state: CareerState = {
  profile,
  league: { season: 1, week: 1, endsAt: Date.UTC(2030, 0, 1), entry: null, standings: [] },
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
const inLeague: CareerState = {
  ...unlocked,
  league: {
    ...state.league,
    entry: { starter: "agumon", rating: 1040, wins: 3, losses: 1, packsLeft: 2, collection },
    standings: [{ place: 7, displayName: "Player", rating: 1040, wins: 3, losses: 1, isSelf: true }],
  },
};

type RenderParams = { route: CareerRoute; signedIn?: boolean; saved?: CareerState };

function renderCareer({ route, signedIn = true, saved = state }: RenderParams) {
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
  const onLeagueGame = vi.fn<(game: CareerLeagueGame) => void>();
  const onFriendGame = vi.fn<(game: CareerFriendGame) => void>();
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
        onFight={onFight}
        onLeagueGame={onLeagueGame}
        onFriendGame={onFriendGame}
      />
    </I18nProvider>,
  );
  return { onExit, onNavigate, onSignIn, onFight, onLeagueGame, onFriendGame };
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the Career Mode HUD", () => {
  it("shows the player and the Bits at home, and leaves the mode through the pause menu", async () => {
    const { onExit } = renderCareer({ route: { section: CareerSection.CITY.value } });
    const hud = within(screen.getByRole("banner"));
    expect(await hud.findByText("1,250")).toBeTruthy();
    expect(hud.getByText("Player")).toBeTruthy();
    expect(hud.queryByText("40")).toBeNull();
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
    CareerSection.LEAGUE.value,
    CareerSection.FRIENDS.value,
    CareerSection.ARENA.value,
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
    [{ section: CareerSection.LEAGUE.value, id: "standings" }, { section: CareerSection.LEAGUE.value }],
    [{ section: CareerSection.LEAGUE_DECKS.value }, { section: CareerSection.LEAGUE.value }],
  ])("goes up one level from %o, with home one tap away", async (route, parent) => {
    const { onNavigate } = renderCareer({ route, saved: inLeague });
    const hud = within(await screen.findByRole("banner"));
    fireEvent.click(await hud.findByRole("button", { name: "Back" }));
    expect(onNavigate).toHaveBeenLastCalledWith(parent);
    fireEvent.click(hud.getByRole("button", { name: "City" }));
    expect(onNavigate).toHaveBeenLastCalledWith({ section: CareerSection.CITY.value });
  });

  it("welcomes a guest and asks for a sign-in", () => {
    const { onSignIn } = renderCareer({ route: { section: CareerSection.CITY.value }, signedIn: false });
    expect(screen.getByRole("region", { name: "Jijimon" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(onSignIn).toHaveBeenCalledOnce();
  });
});

describe("home", () => {
  it("opens fight prep against the next rival from the largest tile", async () => {
    const { onNavigate } = renderCareer({ route: { section: CareerSection.CITY.value } });
    fireEvent.click(await screen.findByRole("button", { name: /^Journey.*Fight Palmon/ }));
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith({ section: CareerSection.FIGHT.value, id: "palmon" });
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

  it.each([
    [/^Lab/, "Lab: beat Drimogemon (2-1)"],
    [/^Arena/, "Arena: beat Greymon (1-4)"],
    [/^Ranked/, "Beat every rival in Journey and Back Dimension (1/42). Bonus goals are optional."],
  ])("tells who opens %s when the player taps it early", async (name, message) => {
    const { onNavigate } = renderCareer({ route: { section: CareerSection.CITY.value } });
    fireEvent.click(await screen.findByRole("button", { name }));
    expect(screen.getByRole("status").textContent).toBe(message);
    expect(onNavigate).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("counts the unopened boosters, and none for Ranked before the player joins", async () => {
    const packs = { "BT-01": 2, "BT-02": 1 };
    const saved = { ...inLeague, profile: { ...completed, collection: { ...collection, packs } } };
    renderCareer({ route: { section: CareerSection.CITY.value }, saved });
    expect(await screen.findByRole("button", { name: /^Boosters\s*3$/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Ranked\s*2$/ })).toBeTruthy();
    cleanup();
    renderCareer({ route: { section: CareerSection.CITY.value }, saved: unlocked });
    expect(await screen.findByRole("button", { name: "Ranked" })).toBeTruthy();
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
  it("opens fight prep for the next rival, and keeps a rematch shut before the arena opens", async () => {
    const { onNavigate } = renderCareer({ route: { section: CareerSection.JOURNEY.value } });
    const panel = within(await screen.findByRole("region", { name: "Regions" }));
    const rivals = within(panel.getByRole("list", { name: "Rivals" })).getAllByRole("button");
    expect(rivals).toHaveLength(careerRegions[0]!.foes.length);
    expect(rivals[1]!.textContent).toContain("Next");
    fireEvent.click(panel.getByRole("button", { name: "Fight Palmon" }));
    expect(onNavigate).toHaveBeenLastCalledWith({ section: CareerSection.FIGHT.value, id: "palmon" });
    fireEvent.click(rivals[0]!);
    expect(panel.queryByRole("button", { name: /^Fight/ })).toBeNull();
    expect(rivals[0]!.getAttribute("aria-current")).toBe("true");
  });

  it("steps to the next region, and jumps to any region from the title", async () => {
    renderCareer({ route: { section: CareerSection.JOURNEY.value } });
    const panel = within(await screen.findByRole("region", { name: "Regions" }));
    fireEvent.click(panel.getByRole("button", { name: careerRegions[1]!.name }));
    const title = panel.getByRole("button", { name: new RegExp(`^${careerRegions[1]!.name}`) });
    expect(panel.getByText(/^Clear Native Forest first/)).toBeTruthy();
    expect(panel.queryByRole("button", { name: /^Fight/ })).toBeNull();
    fireEvent.click(title);
    const sheet = within(screen.getByRole("dialog", { name: "Regions" }));
    expect(sheet.getAllByRole("button", { name: /\. / })).toHaveLength(careerRegions.length + 1);
    fireEvent.click(sheet.getByRole("button", { name: /^Native Forest/ }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(panel.getByRole("button", { name: "Fight Palmon" })).toBeTruthy();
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
    fireEvent.click(panel.getByRole("button", { name: /^Clear Native Forest first/ }));
    expect(panel.getByRole("button", { name: "Fight Palmon" })).toBeTruthy();
  });
});

describe("fight prep", () => {
  it("shows the prize of the first win and the bonus, and starts the fight with the deck in use", async () => {
    const { onFight } = renderCareer({ route: { section: CareerSection.FIGHT.value, id: "palmon" }, saved: ready });
    const rival = within(await screen.findByRole("region", { name: "Palmon" }));
    expect(rival.getByText("First win")).toBeTruthy();
    expect(rival.getByText(/^Bonus/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Start fight" }));
    expect(onFight).toHaveBeenCalledExactlyOnceWith({ foeId: "palmon", deckId: "first" });
  });

  it("previews the rematch payout for a completed Journey before joining Ranked", async () => {
    renderCareer({ route: { section: CareerSection.FIGHT.value, id: "agumon" }, saved: unlocked });
    const rival = within(await screen.findByRole("region", { name: "Agumon" }));
    expect(rival.getByText("Rematch")).toBeTruthy();
    expect(rival.getByText("2,500 Bits")).toBeTruthy();
    expect(rival.getByText("12,000 Data")).toBeTruthy();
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
    expect(await screen.findByText(/^Clear Native Forest first/)).toBeTruthy();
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

describe("Ranked", () => {
  it.each([
    { section: CareerSection.LEAGUE.value },
    { section: CareerSection.LEAGUE.value, id: "standings" },
    { section: CareerSection.LEAGUE.value, id: "boosters" },
    { section: CareerSection.LEAGUE_DECKS.value, id: "new" },
  ])("locks a direct link to $section $id until every rival is beaten", async (route) => {
    const saved = { ...inLeague, profile: { ...completed, victories: completed.victories.slice(0, -1) } };
    const { onNavigate } = renderCareer({ route, saved });
    expect((await screen.findByRole("progressbar", { name: /41\/42/ })).getAttribute("aria-valuenow")).toBe("41");
    expect(screen.getByRole("heading", { name: "Ranked", level: 1 })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Find match" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Go to Journey" }));
    expect(onNavigate).toHaveBeenCalledWith({ section: CareerSection.JOURNEY.value });
  });

  const journeyDeck = { ...deck, id: "journey", name: "Journey build", mainDeck: ["BT1-009"] };
  const withJourneyDeck = {
    ...inLeague,
    profile: {
      ...completed,
      collection: { ...collection, decks: [deck, journeyDeck], cards: { ...collection.cards, "BT1-009": 1 } },
    },
  };

  it("keeps sorting but removes historical queues from Ranked deck sources", async () => {
    renderCareer({ route: { section: CareerSection.LEAGUE_DECKS.value, id: "from-account" }, saved: inLeague });
    expect(await screen.findByRole("combobox", { name: "Sort" })).toBeTruthy();
    expect(screen.queryByRole("combobox", { name: "Set" })).toBeNull();
  });

  it("offers Journey builds once in the Ranked picker and opens a seasonal copy", async () => {
    const { onNavigate, onLeagueGame } = renderCareer({
      route: { section: CareerSection.LEAGUE.value },
      saved: withJourneyDeck,
    });
    fireEvent.click(await screen.findByRole("button", { name: /First deck/ }));
    const picker = within(screen.getByRole("dialog"));
    expect(picker.getAllByText("First deck")).toHaveLength(1);
    fireEvent.click(picker.getByRole("button", { name: /Journey build.*4\/5/ }));
    expect(onNavigate).toHaveBeenCalledWith({ section: CareerSection.LEAGUE_DECKS.value, id: journeyDeck.id });
    expect(onLeagueGame).not.toHaveBeenCalled();
  });

  it("lists Journey builds alongside the seasonal decks", async () => {
    const { onNavigate } = renderCareer({
      route: { section: CareerSection.LEAGUE_DECKS.value },
      saved: withJourneyDeck,
    });
    fireEvent.click(await screen.findByRole("button", { name: /Journey build.*4\/5/ }));
    expect(onNavigate).toHaveBeenCalledWith({ section: CareerSection.LEAGUE_DECKS.value, id: journeyDeck.id });
  });

  it("checks a Journey copy against the seasonal collection before allowing a save", async () => {
    renderCareer({ route: { section: CareerSection.LEAGUE_DECKS.value, id: journeyDeck.id }, saved: withJourneyDeck });
    const buttons = await screen.findAllByRole("button", { name: /Save.*Missing cards: 1/ });
    expect(buttons.every((button) => button.hasAttribute("disabled"))).toBe(true);
  });

  it("offers the active Journey deck first and guards incomplete builds before joining", async () => {
    const custom = { ...deck, id: "custom", name: "Custom deck" };
    localStorage.setItem("aegis.career.deck.journey", custom.id);
    const saved = {
      ...unlocked,
      profile: { ...completed, collection: { ...collection, decks: [journeyDeck, deck, custom] } },
    };
    renderCareer({ route: { section: CareerSection.LEAGUE.value }, saved });
    const page = within(await screen.findByRole("region", { name: "Choose your deck" }));
    expect(page.getByRole("button", { name: /Custom deck/, pressed: true })).toBeTruthy();
    fireEvent.click(page.getByRole("button", { name: /^Journey build/ }));
    expect(page.getByRole("button", { name: "Join with Journey build" }).hasAttribute("disabled")).toBe(true);
    fireEvent.click(page.getByRole("button", { name: /^Custom deck/ }));
    fireEvent.click(page.getByRole("button", { name: "Deck list" }));
    const preview = within(screen.getByRole("dialog", { name: "Custom deck" }));
    fireEvent.click(preview.getByRole("button", { name: "Join with Custom deck" }));
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining("/league/join"),
      expect.objectContaining({
        body: JSON.stringify({
          deckId: custom.id,
          expectedDeck: { name: custom.name, mainDeck: custom.mainDeck, eggDeck: custom.eggDeck },
          season: saved.league.season,
        }),
      }),
    );
  });

  it("keeps all three starters and their previews available as an alternative", async () => {
    renderCareer({ route: { section: CareerSection.LEAGUE.value }, saved: unlocked });
    const page = within(await screen.findByRole("region", { name: "Choose your deck" }));
    fireEvent.click(page.getByRole("button", { name: "Starter decks" }));
    expect(page.getAllByRole("radio")).toHaveLength(3);
    fireEvent.click(page.getByRole("radio", { name: "Cocytus Blue" }));
    expect(page.getByRole("button", { name: "Join with Cocytus Blue" })).toBeTruthy();
    fireEvent.click(page.getByRole("button", { name: "Deck list" }));
    expect(screen.getByRole("dialog", { name: "Cocytus Blue" })).toBeTruthy();
  });

  it("opens the chosen starter after Ranked accepts the enrollment", async () => {
    const { onNavigate } = renderCareer({ route: { section: CareerSection.LEAGUE.value }, saved: unlocked });
    const page = within(await screen.findByRole("region", { name: "Choose your deck" }));
    fireEvent.click(page.getByRole("button", { name: "Starter decks" }));
    vi.mocked(fetch).mockResolvedValueOnce(new Response(JSON.stringify(inLeague)));
    fireEvent.click(page.getByRole("button", { name: "Join with Gaia Red" }));
    await waitFor(() =>
      expect(onNavigate).toHaveBeenCalledWith({ section: CareerSection.LEAGUE_STARTER.value, id: "ST1" }),
    );
  });

  it.each([
    [CareerSection.LEAGUE_STARTER.value, "×1", CareerSection.LEAGUE.value],
    [CareerSection.STARTER.value, "×4", CareerSection.CITY.value],
  ] as const)("restores the correct Hammer Spark count and destination for %s", async (section, count, destination) => {
    vi.spyOn(motionPreference, "useReduced").mockReturnValue(true);
    const starter = CareerStarter.GABUMON;
    const ranked = getCareerStarterMain({ starter, scope: CareerScope.LEAGUE.value });
    const saved: CareerState = {
      profile: {
        ...completed,
        starters: [starter.value],
        collection: { ...collection, cards: Object.fromEntries(starter.main) },
      },
      league: {
        ...inLeague.league,
        entry: {
          ...inLeague.league.entry!,
          starter: starter.value,
          collection: { ...collection, cards: Object.fromEntries(ranked) },
        },
      },
    };
    const { onNavigate } = renderCareer({ route: { section, id: starter.productId }, saved });
    const hammerSpark = await screen.findByRole("button", { name: /ST2-13/ });
    expect(hammerSpark.closest("li")?.textContent).toBe(count);
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(onNavigate).toHaveBeenCalledWith({ section: destination }));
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

  it("goes straight to the Ranked lobby when playing a copy of a personal deck", async () => {
    renderCareer({ route: { section: CareerSection.LEAGUE.value }, saved: unlocked });
    const join = await screen.findByRole("button", { name: "Join with First deck" });
    const league = { ...inLeague.league, entry: { ...inLeague.league.entry!, starter: null } };
    vi.mocked(fetch).mockResolvedValueOnce(new Response(JSON.stringify({ ...unlocked, league })));
    fireEvent.click(join);
    expect(await screen.findByRole("button", { name: "Find match" })).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("offers the latest set first regardless of the deck", async () => {
    renderCareer({ route: { section: CareerSection.LEAGUE.value, id: "boosters" }, saved: inLeague });
    const page = within(await screen.findByRole("region", { name: "Ranked boosters" }));
    expect(page.getByRole("button", { pressed: true }).textContent).toMatch(/^EX13/);
    expect(page.queryByText(/^Band /)).toBeNull();
  });

  type BoosterParams = { packsLeft: number; packs: Record<string, number> };

  function createBoosterState({ packsLeft, packs }: BoosterParams): CareerState {
    return {
      ...inLeague,
      league: {
        ...inLeague.league,
        week: 2,
        entry: { ...inLeague.league.entry!, packsLeft, collection: { ...collection, packs } },
      },
    };
  }

  const boosterRoute = { section: CareerSection.LEAGUE.value, id: "boosters" };

  it("opens on sealed packs and submits only the selected product in Ranked", async () => {
    renderCareer({ route: boosterRoute, saved: createBoosterState({ packsLeft: 4, packs: { BT4: 1, BT5: 6 } }) });
    const page = within(await screen.findByRole("region", { name: "Ranked boosters" }));
    expect(page.getByRole("button", { name: "To open · 7", current: "page" })).toBeTruthy();
    fireEvent.click(page.getByRole("button", { name: /^BT5/ }));
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(JSON.stringify({ state: createBoosterState({ packsLeft: 4, packs: { BT4: 1 } }), packs: [] })),
    );
    fireEvent.click(page.getByRole("button", { name: "Open 6: BT5" }));
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining("/packs/open"),
      expect.objectContaining({
        body: JSON.stringify({ productId: "BT5", amount: 6, season: inLeague.league.season, scope: "league" }),
      }),
    );
  });

  it("switches from claiming the last weekly pack to opening that set", async () => {
    renderCareer({ route: boosterRoute, saved: createBoosterState({ packsLeft: 1, packs: { BT4: 1, BT5: 5 } }) });
    const page = within(await screen.findByRole("region", { name: "Ranked boosters" }));
    fireEvent.click(page.getByRole("button", { name: "To claim · 1" }));
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(JSON.stringify(createBoosterState({ packsLeft: 0, packs: { BT4: 1, BT5: 6 } }))),
    );
    fireEvent.click(page.getByRole("button", { name: /^BT5/ }));
    fireEvent.click(page.getByRole("button", { name: "Claim 1 · BT5" }));
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining("/league/packs"),
      expect.objectContaining({
        body: JSON.stringify({ productId: "BT5", amount: 1, season: inLeague.league.season }),
      }),
    );
    expect(await page.findByRole("button", { name: "Open 6: BT5" })).toBeTruthy();
    expect(page.queryByRole("button", { name: /To claim/ })).toBeNull();
  });

  it("shows the next weekly reward once everything is open", async () => {
    const { onNavigate } = renderCareer({
      route: boosterRoute,
      saved: createBoosterState({ packsLeft: 0, packs: {} }),
    });
    const page = within(await screen.findByRole("region", { name: "Ranked boosters" }));
    expect(page.getByText("Week 3 · +4 boosters")).toBeTruthy();
    fireEvent.click(page.getByRole("button", { name: "Ranked" }));
    expect(onNavigate).toHaveBeenCalledWith({ section: CareerSection.LEAGUE.value });
  });

  it("finds a match in one tap", async () => {
    const { onLeagueGame } = renderCareer({ route: { section: CareerSection.LEAGUE.value }, saved: inLeague });
    fireEvent.click(await screen.findByRole("button", { name: "Find match" }));
    expect(onLeagueGame).toHaveBeenCalledOnce();
    expect(onLeagueGame.mock.calls[0]![0]).toMatchObject({
      band: "standard",
      isPractice: false,
      deck: { id: "first" },
    });
  });

  it("uses the player's own podium portrait and frame beside the Ranked score", async () => {
    const league: CareerState["league"] = {
      ...inLeague.league,
      standings: [
        { place: 1, displayName: "Leader", rating: 1100, wins: 4, losses: 0, isSelf: false },
        { place: 2, displayName: "Runner-up", rating: 1080, wins: 3, losses: 0, isSelf: false },
        { ...inLeague.league.standings[0]!, place: 3, avatarId: "greymon" },
      ],
    };
    renderCareer({ route: { section: CareerSection.LEAGUE.value }, saved: { ...inLeague, league } });
    await screen.findByRole("button", { name: /Standings.*#3/ });
    const portrait = document.querySelector(".career-rank__results .ranked-equipped");
    expect(portrait?.getAttribute("data-tier")).toBe("bronze");
    expect(portrait?.querySelector("img")?.getAttribute("src")).toBe("/avatars/digimon-world-1/greymon.png");
    expect(document.querySelector('img[src*="/career-hud/ranks/"]')).toBeNull();
  });

  it("uses initials and the rating frame when the player has no portrait and is outside the podium", async () => {
    renderCareer({ route: { section: CareerSection.LEAGUE.value }, saved: inLeague });
    await screen.findByRole("button", { name: /Standings.*#7/ });
    const portrait = document.querySelector(".career-rank__results .ranked-equipped");
    expect(portrait?.textContent).toBe("P");
    expect(portrait?.getAttribute("data-tier")).toBe("silver");
  });

  it("keeps the standings, the boosters and the allowed sets one tap away", async () => {
    const { onNavigate } = renderCareer({ route: { section: CareerSection.LEAGUE.value }, saved: inLeague });
    fireEvent.click(await screen.findByRole("button", { name: "Allowed sets: All sets" }));
    expect(within(screen.getByRole("dialog")).getByText(/Everyone shares one queue/)).toBeTruthy();
    expect(
      within(screen.getByRole("dialog")).getByText(/When the season ends,.*Ranked.*packs.*Journey collection/),
    ).toBeTruthy();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Close" }));
    fireEvent.click(screen.getByRole("button", { name: "Standings #7" }));
    expect(onNavigate).toHaveBeenLastCalledWith({ section: CareerSection.LEAGUE.value, id: "standings" });
    fireEvent.click(screen.getByRole("button", { name: /^Boosters/ }));
    expect(onNavigate).toHaveBeenLastCalledWith({ section: CareerSection.LEAGUE.value, id: "boosters" });
  });

  it("keeps standings reachable while the player has no place", async () => {
    const saved = { ...inLeague, league: { ...inLeague.league, standings: [] } };
    const { onNavigate } = renderCareer({ route: { section: CareerSection.LEAGUE.value }, saved });
    const action = await screen.findByRole("button", { name: "Standings" });
    expect(within(action).getByText("Standings").classList.contains("aegis-sr-only")).toBe(false);
    fireEvent.click(action);
    expect(onNavigate).toHaveBeenCalledWith({ section: CareerSection.LEAGUE.value, id: "standings" });
  });

  it("marks the player in the standings", async () => {
    renderCareer({ route: { section: CareerSection.LEAGUE.value, id: "standings" }, saved: inLeague });
    const page = within(await screen.findByRole("region", { name: "Standings" }));
    expect(page.getByRole("listitem", { current: true }).textContent).toContain("3 W · 1 L");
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

describe("the laboratory and the arena as places", () => {
  it("reviews exact quantities and alternate art separately before submitting a dismantle", async () => {
    const lab = {
      ...profile,
      victories: ["drimogemon"],
      collection: { ...collection, cards: { ...collection.cards, "BT4-011": 5 }, alternateArts: { "BT4-011_P1": 2 } },
    };
    renderCareer({ route: { section: CareerSection.LAB.value }, saved: { ...state, profile: lab } });
    fireEvent.click(await screen.findByRole("button", { name: "Take apart" }));
    expect(screen.getByText(/Each card returns 50%/)).toBeTruthy();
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

  it.each([CareerSection.LAB.value, CareerSection.ARENA.value])(
    "leads from the locked %s to the rival who opens it",
    async (section) => {
      const { onNavigate } = renderCareer({ route: { section } });
      expect(await screen.findByText(/^Beat \w+ · \d-\d /)).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: "Go to Journey" }));
      expect(onNavigate.mock.calls[0]![0].section).toBe(CareerSection.JOURNEY.value);
      expect(document.querySelector(".career-desk__window")).toBeNull();
    },
  );
});
