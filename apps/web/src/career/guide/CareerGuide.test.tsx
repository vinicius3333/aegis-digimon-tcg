import type { CareerProfile, CareerState } from "@aegis/shared/career/CareerContracts";
import { careerRivalIds } from "@aegis/shared/career/careerRivalIds";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerScreen } from "@/career/CareerScreen";
import { CareerSection } from "@/career/CareerSection";
import { expandCareerCounts } from "@/career/deckView/expandCareerCounts";
import { createCareerPadController } from "@/career/gamepad/createCareerPadController";
import { careerGuidePreference } from "@/career/guide/careerGuidePreference";
import { CareerGuideTopic } from "@/career/guide/CareerGuideTopic";
import { motionPreference } from "@/design/motion/motionPreference";
import { ArenaInputCommand } from "@/game/input/ArenaInputCommand";
import { I18nProvider } from "@/i18n/I18nProvider";
import { DEFAULT_PLAYER } from "@/identity";

const { main, eggs, value: starter } = CareerStarter.AGUMON;
const newProfile: CareerProfile = {
  starters: [starter],
  bits: 0,
  data: 0,
  victories: [],
  goals: [],
  collection: {
    cards: Object.fromEntries([...main, ...eggs]),
    packs: {},
    decks: [
      {
        id: "first",
        name: "First deck",
        mainDeck: expandCareerCounts(main),
        eggDeck: expandCareerCounts(eggs),
        updatedAt: 0,
      },
    ],
  },
  missions: [],
  choice: null,
  lastReward: null,
  lastMatch: null,
  challenges: [],
  arenaWins: 0,
  roguelike: null,
};
const playedProfile: CareerProfile = { ...newProfile, victories: ["agumon"] };
const city: CareerRoute = { section: CareerSection.CITY.value };
const arena: CareerRoute = { section: CareerSection.ROGUELIKE.value };

type RenderParams = { route?: CareerRoute; profile?: CareerProfile | null };

function renderCareer({ route = city, profile = newProfile }: RenderParams = {}) {
  const onNavigate = vi.fn<(next: CareerRoute) => void>();
  let saved: CareerState = { profile };
  vi.stubGlobal(
    "fetch",
    vi.fn<(url: string) => Promise<Response>>(async (url) => {
      if (String(url).endsWith("/career/start")) {
        saved = { profile: newProfile };
      }
      const body = String(url).endsWith("/career/trades") ? { friends: [], trades: [], tradesLeft: 5 } : saved;
      return new Response(JSON.stringify(body), { status: 200 });
    }),
  );

  function Harness() {
    const [current, setCurrent] = useState(route);
    return (
      <CareerScreen
        route={current}
        signedIn
        site={{ player: { ...DEFAULT_PLAYER, name: "Player" }, onOpenFeedback: () => {} }}
        accountDecks={[]}
        onExit={() => {}}
        onNavigate={(next) => {
          onNavigate(next);
          setCurrent(next);
        }}
        onSignIn={() => {}}
        onFight={() => {}}
        onFriendGame={() => {}}
        onArena={() => {}}
      />
    );
  }

  render(<Harness />, { wrapper: I18nProvider });
  return { onNavigate };
}

const clickInGuide = (name: string | RegExp) =>
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name }));

async function openTopics() {
  fireEvent.click(await screen.findByRole("button", { name: "Guide" }));
  return screen.findByRole("dialog", { name: "Guide" });
}

beforeEach(() => {
  vi.spyOn(motionPreference, "useReduced").mockReturnValue(true);
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the introduction to each place", () => {
  it("opens once when a new player reaches the city, after the starter deck", async () => {
    const { onNavigate } = renderCareer({ profile: null });
    fireEvent.click(await screen.findByRole("button", { name: /^Pick Agumon/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Continue" }));
    expect(await screen.findByRole("dialog", { name: "Career Mode" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
    onNavigate.mockClear();
    clickInGuide("Start playing");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onNavigate).not.toHaveBeenCalled();
    cleanup();
    renderCareer();
    await screen.findByRole("button", { name: "Guide" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("stays closed in the city for a player who has already won", async () => {
    renderCareer({ profile: playedProfile });
    await screen.findByRole("button", { name: "Guide" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it.each([
    ["Journey", CareerSection.JOURNEY.value, undefined],
    ["Rivals", CareerSection.FIGHT.value, "palmon"],
    ["Boosters", CareerSection.SHOP.value, undefined],
    ["Friends", CareerSection.FRIENDS.value, undefined],
    ["Arena", CareerSection.ROGUELIKE.value, undefined],
  ])("explains %s on the first visit only", async (title, section, id) => {
    const visit = { route: { section, id }, profile: playedProfile };
    renderCareer(visit);
    expect(await screen.findByRole("dialog", { name: title })).toBeTruthy();
    clickInGuide("Got it");
    expect(screen.queryByRole("dialog")).toBeNull();
    cleanup();
    renderCareer(visit);
    await waitFor(() => expect(screen.queryByText(/Loading/)).toBeNull());
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("leaves the way to the first fight free", async () => {
    renderCareer({ route: { section: CareerSection.FIGHT.value, id: "agumon" } });
    await screen.findByRole("button", { name: "Start fight" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("explains the Laboratory only after it opens", async () => {
    const route = { section: CareerSection.LAB.value };
    renderCareer({ route, profile: playedProfile });
    await waitFor(() => expect(screen.queryByText(/Loading/)).toBeNull());
    expect(screen.queryByRole("dialog")).toBeNull();
    cleanup();
    renderCareer({ route, profile: { ...playedProfile, victories: [...careerRivalIds] } });
    expect(await screen.findByRole("dialog", { name: "Laboratory" })).toBeTruthy();
  });
});

describe("the list of topics", () => {
  it("opens from the pause menu on any page and gives focus back", async () => {
    careerGuidePreference.markShown(CareerGuideTopic.BOOSTERS.value);
    renderCareer({ route: { section: CareerSection.SHOP.value }, profile: playedProfile });
    const pause = await screen.findByRole("button", { name: /^Pause/ });
    await waitFor(() => expect(screen.queryByText(/Loading/)).toBeNull());
    pause.focus();
    fireEvent.click(pause);
    clickInGuide("Guide");
    fireEvent.keyDown(screen.getByRole("dialog", { name: "Guide" }), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(pause);
  });

  it("goes back from a topic to its tile, and then to the button in the city", async () => {
    renderCareer({ profile: playedProfile });
    (await screen.findByRole("button", { name: "Guide" })).focus();
    await openTopics();
    clickInGuide("Boosters");
    const topic = screen.getByRole("dialog", { name: "Boosters" });
    expect(document.activeElement?.textContent).toBe("Go to the Shop");
    fireEvent.keyDown(topic, { key: "Escape" });
    expect(screen.getByRole("dialog", { name: "Guide" })).toBeTruthy();
    expect(document.activeElement?.textContent).toBe("Boosters");
    clickInGuide("Close");
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Guide");
  });

  it.each([
    ["Career Mode", "See my decks", { section: CareerSection.DECKS.value }],
    ["Journey", "Go to Journey", { section: CareerSection.JOURNEY.value }],
    ["Rivals", "Fight Greymon", { section: CareerSection.FIGHT.value, id: "greymon" }],
    ["Arena", "Enter the Arena", arena],
    ["Boosters", "Go to the Shop", { section: CareerSection.SHOP.value }],
    ["Laboratory", "Go to the Laboratory", { section: CareerSection.LAB.value }],
    ["Friends", "See friends", { section: CareerSection.FRIENDS.value }],
  ])("takes the player from %s to its place", async (topic, action, place) => {
    const { onNavigate } = renderCareer({ profile: playedProfile });
    await openTopics();
    clickInGuide(topic);
    clickInGuide(action);
    await waitFor(() => expect(onNavigate).toHaveBeenCalledExactlyOnceWith(place));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it.each([
    ["the next open rival", playedProfile.victories, "greymon", ["First win", "Bonus", "Rematch"]],
    ["the last boss after the whole Journey", careerRivalIds, "susanoomon", ["Rematch"]],
  ])("shows the prizes of %s", async (_, victories, rival, prizes) => {
    renderCareer({ profile: { ...playedProfile, victories: [...victories] } });
    await openTopics();
    clickInGuide("Rivals");
    const dialog = screen.getByRole("dialog", { name: "Rivals" });
    expect(dialog.querySelector(`.career-charm[src$="/${rival}.webp"]`)).toBeTruthy();
    expect([...dialog.querySelectorAll("dt")].map(({ textContent }) => textContent)).toEqual(prizes);
  });

  it("opens the mission board and names the rival who opens the missions", async () => {
    renderCareer({ profile: playedProfile });
    await openTopics();
    clickInGuide("Missions");
    expect(screen.getByText(/^Missions: .*Palmon/)).toBeTruthy();
    clickInGuide("See missions");
    expect(screen.getByRole("dialog", { name: "Challenges" })).toBeTruthy();
  });
});

it("does not explain a place again to a player who comes from its topic", async () => {
  const { onNavigate } = renderCareer({ profile: playedProfile });
  await openTopics();
  clickInGuide("Arena");
  clickInGuide("Enter the Arena");
  await waitFor(() => expect(onNavigate).toHaveBeenCalledWith(arena));
  await screen.findByRole("button", { name: /^Start/ });
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("turns pages and closes with the controller", async () => {
  vi.spyOn(HTMLElement.prototype, "getClientRects").mockImplementation(function (this: HTMLElement) {
    return (this.isConnected ? [{}] : []) as unknown as DOMRectList;
  });
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 50, 50));
  renderCareer({ profile: playedProfile });
  await openTopics();
  clickInGuide("Career Mode");
  const controller = createCareerPadController({
    getRoot: () => document.querySelector(".career-shell"),
    onMain: () => {},
  });
  const press = (command: ArenaInputCommand) => act(() => controller.handle(command));
  controller.wake();
  press(ArenaInputCommand.NEXT_REGION.value);
  await screen.findByRole("dialog", { name: "Journey" });
  press(ArenaInputCommand.NEXT_REGION.value);
  await screen.findByRole("dialog", { name: "Rivals" });
  press(ArenaInputCommand.PREVIOUS_REGION.value);
  await screen.findByRole("dialog", { name: "Journey" });
  press(ArenaInputCommand.CANCEL.value);
  expect(await screen.findByRole("dialog", { name: "Guide" })).toBeTruthy();
  controller.release();
});
