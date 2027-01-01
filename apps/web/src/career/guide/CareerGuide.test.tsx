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
  roguelike: null,
};
const playedProfile: CareerProfile = { ...newProfile, victories: ["agumon"] };
const city: CareerRoute = { section: CareerSection.CITY.value };
const arena: CareerRoute = { section: CareerSection.ROGUELIKE.value };
const topicCount = Object.keys(CareerGuideTopic).length;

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

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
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

describe("the first tour", () => {
  it("opens once when a new player reaches the city, after the starter deck", async () => {
    renderCareer({ profile: null });
    fireEvent.click(await screen.findByRole("button", { name: /^Pick Agumon/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Continue" }));
    expect(await screen.findByRole("dialog", { name: "Career Mode" })).toBeTruthy();
    click("Skip guide");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    cleanup();
    renderCareer();
    await screen.findByRole("button", { name: "Guide" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("walks through every topic and ends in the city", async () => {
    const { onNavigate } = renderCareer();
    await screen.findByRole("dialog", { name: "Career Mode" });
    for (let step = 1; step < topicCount; step++) {
      clickInGuide("Next");
    }
    expect(screen.getByRole("dialog", { name: "Friends" })).toBeTruthy();
    clickInGuide("Previous");
    expect(screen.getByRole("dialog", { name: "Missions" })).toBeTruthy();
    clickInGuide("Next");
    clickInGuide("Start playing");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it("stays closed for a player who has already won", async () => {
    renderCareer({ profile: playedProfile });
    await screen.findByRole("button", { name: "Guide" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("the list of topics", () => {
  it("opens from the pause menu on any page and gives focus back", async () => {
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
    ["Rivals", "Fight Palmon", { section: CareerSection.FIGHT.value, id: "palmon" }],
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
    ["the next open rival", playedProfile.victories, "palmon", ["First win", "Bonus", "Rematch"]],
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

describe("the Arena part", () => {
  it("shows once on the first visit", async () => {
    renderCareer({ route: arena, profile: playedProfile });
    await screen.findByRole("dialog", { name: "Arena" });
    expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
    clickInGuide("Enter the Arena");
    expect(screen.queryByRole("dialog")).toBeNull();
    cleanup();
    renderCareer({ route: arena, profile: playedProfile });
    await screen.findByRole("button", { name: /^Start/ });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("does not repeat for a player who comes from the Arena topic", async () => {
    const { onNavigate } = renderCareer({ profile: playedProfile });
    await openTopics();
    clickInGuide("Arena");
    clickInGuide("Enter the Arena");
    await waitFor(() => expect(onNavigate).toHaveBeenCalledWith(arena));
    await screen.findByRole("button", { name: /^Start/ });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

it("turns pages and closes with the controller", async () => {
  vi.spyOn(HTMLElement.prototype, "getClientRects").mockImplementation(function (this: HTMLElement) {
    return (this.isConnected ? [{}] : []) as unknown as DOMRectList;
  });
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 50, 50));
  renderCareer();
  await screen.findByRole("dialog", { name: "Career Mode" });
  const controller = createCareerPadController({
    getRoot: () => document.querySelector(".career-shell"),
    onMain: () => {},
  });
  const press = (command: ArenaInputCommand) => act(() => controller.handle(command));
  controller.wake();
  press(ArenaInputCommand.CONFIRM.value);
  await screen.findByRole("dialog", { name: "Journey" });
  press(ArenaInputCommand.NEXT_REGION.value);
  await screen.findByRole("dialog", { name: "Rivals" });
  press(ArenaInputCommand.PREVIOUS_REGION.value);
  await screen.findByRole("dialog", { name: "Journey" });
  press(ArenaInputCommand.CANCEL.value);
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  controller.release();
});
