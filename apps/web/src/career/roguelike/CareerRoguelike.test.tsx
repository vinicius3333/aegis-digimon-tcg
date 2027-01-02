import type { CareerCollection, CareerProfile } from "@aegis/shared/career/CareerContracts";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { getRoguelikePrize } from "@aegis/shared/roguelike/getRoguelikePrize";
import type { RoguelikeRun } from "@aegis/shared/roguelike/RoguelikeRun";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CareerRoute } from "@/career/CareerRoute";
import { expandCareerCounts } from "@/career/deckView/expandCareerCounts";
import { CareerRoguelike } from "@/career/roguelike/CareerRoguelike";
import { RoguelikePrize } from "@/career/roguelike/RoguelikePrize";
import type { RunCareerAction } from "@/career/useCareer";
import { I18nProvider } from "@/i18n/I18nProvider";

const { AGUMON } = CareerStarter;
const deck = {
  id: "first",
  name: "First deck",
  mainDeck: expandCareerCounts(AGUMON.main),
  eggDeck: expandCareerCounts(AGUMON.eggs),
  updatedAt: 0,
};
const collection: CareerCollection = {
  cards: Object.fromEntries([...AGUMON.main, ...AGUMON.eggs]),
  packs: {},
  decks: [deck],
};
const profile: CareerProfile = {
  starters: ["agumon"],
  bits: 0,
  data: 0,
  victories: ["agumon"],
  goals: [],
  collection,
  missions: [],
  choice: null,
  lastReward: null,
  lastMatch: null,
  challenges: [],
  arenaWins: 0,
  roguelike: null,
};
const run: RoguelikeRun = {
  id: "run",
  status: "playing",
  wins: 1,
  hearts: 2,
  fullGames: 2,
  perks: ["fortress"],
  offer: [],
  lastMatch: null,
};
const prize = { bits: 5000, data: 0, packs: { st1: 1 } };
const lost = { matchId: "match", won: false, stake: "full", bits: 250, lostPerk: "power" } as const;

type RenderParams = { roguelike: RoguelikeRun | null; saved?: Partial<CareerProfile>; matchId?: string };

function renderArena({ roguelike, saved, matchId }: RenderParams) {
  const fetcher = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async (url) =>
    Response.json(url.endsWith("/claim") ? { state: { profile }, prize } : { profile }),
  );
  vi.stubGlobal("fetch", fetcher);
  const onNavigate = vi.fn<(route: CareerRoute) => void>();
  const onPlay = vi.fn<(deckId: string) => void>();
  const runAction: RunCareerAction = (action) => action();
  render(
    <I18nProvider>
      <CareerRoguelike
        matchId={matchId}
        profile={{ ...profile, ...saved, roguelike }}
        busy={false}
        run={runAction}
        onReload={async () => undefined}
        onNavigate={onNavigate}
        onPlay={onPlay}
      />
    </I18nProvider>,
  );
  return {
    onNavigate,
    onPlay,
    getRequests: () => fetcher.mock.calls.map(([url, init]) => [url.split("/roguelike/")[1], init?.body]),
  };
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the Arena run", () => {
  it("explains a run before it starts: the goal, the steps, the top prize and the lives", () => {
    renderArena({ roguelike: null });
    expect(screen.getByRole("heading", { name: "Win 5 matches before you lose 3" })).toBeTruthy();
    expect(screen.getByRole("img", { name: "3 of 3 lives." })).toBeTruthy();
    const steps = ["Choose 1 of 3 perks", "Bring your deck", "Face another player"];
    const [loop] = screen.getAllByRole("list");
    expect([...loop!.children].map((step) => step.querySelector("strong")?.textContent)).toEqual(steps);
    const { bits } = getRoguelikePrize({ run: { wins: 5, fullGames: 5 }, victories: profile.victories });
    expect(screen.getByText("Win up to")).toBeTruthy();
    expect(screen.getByText(`+${bits.toLocaleString("en")}`)).toBeTruthy();
  });

  it("starts without a deck", async () => {
    const saved = { collection: { ...collection, decks: [] } };
    const { getRequests } = renderArena({ roguelike: null, saved });
    expect(screen.queryByRole("region", { name: "Your deck" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Start a run" }));
    await waitFor(() => expect(getRequests()).toHaveLength(1));
    expect(getRequests()[0]?.[0]).toBe("start");
  });

  it("offers no match without a legal deck, says why and leads to the editor", () => {
    const saved = { collection: { ...collection, decks: [{ ...deck, mainDeck: deck.mainDeck.slice(1) }] } };
    const { onNavigate } = renderArena({ roguelike: run, saved });
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Find a rival" }).disabled).toBe(true);
    expect(screen.getByRole("status").textContent).toContain("50");
    fireEvent.click(screen.getByRole("button", { name: /^Change deck/ }));
    fireEvent.click(screen.getByRole("button", { name: "Edit deck" }));
    expect(onNavigate).toHaveBeenCalledWith({ section: "roguelike-decks", id: "first" });
  });

  it("keeps the last legal deck when the player picks one that is not legal", () => {
    const broken = { ...deck, id: "broken", name: "Broken deck", mainDeck: deck.mainDeck.slice(1) };
    const second = { ...deck, id: "second", name: "Second deck" };
    const saved = { collection: { ...collection, decks: [deck, broken, second] } };
    const { onNavigate, onPlay } = renderArena({ roguelike: run, saved });
    const openMenu = () => fireEvent.click(screen.getByRole("button", { name: /^Change deck/ }));
    openMenu();
    fireEvent.click(screen.getByRole("button", { name: /^Second deck/ }));
    openMenu();
    fireEvent.click(screen.getByRole("button", { name: /^Broken deck.*50/ }));
    expect(onNavigate).toHaveBeenLastCalledWith({ section: "roguelike-decks", id: "broken" });
    fireEvent.click(screen.getByRole("button", { name: "New deck" }));
    expect(onNavigate).toHaveBeenLastCalledWith({ section: "roguelike-decks", id: "new" });
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    fireEvent.click(screen.getByRole("button", { name: "Find a rival" }));
    expect(onPlay).toHaveBeenCalledExactlyOnceWith("second");
  });

  it("shows the perks, the free place and the lives, and looks for a rival with the chosen deck", () => {
    const { onPlay } = renderArena({ roguelike: run });
    expect(screen.getByRole("heading", { name: "Perks you chose" })).toBeTruthy();
    const perks = within(screen.getByRole("list", { name: "Perks you chose" }));
    expect(perks.getAllByRole("listitem")).toHaveLength(2);
    expect(perks.getByText("Win the next match to hold one more perk")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "1 of 5 wins" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Find a rival" }));
    expect(onPlay).toHaveBeenCalledWith("first");
  });

  it("names the perk that a new one replaces and saves the choice", async () => {
    vi.useFakeTimers({ toFake: ["performance"] });
    const { getRequests } = renderArena({
      roguelike: { ...run, perks: ["fortress", "power"], offer: ["assault", "recovery", "resources"] },
    });
    expect(screen.getByText(/^The new one takes the place of/)).toBeTruthy();
    expect(screen.getByRole("img", { name: "1 of 5 wins" })).toBeTruthy();
    vi.advanceTimersByTime(500);
    const [first] = within(document.querySelector<HTMLElement>(".perk-picker")!).getAllByRole("button");
    fireEvent.click(first!);
    await waitFor(() => expect(getRequests()).toHaveLength(1));
    expect(getRequests()).toEqual([["perk", JSON.stringify({ perk: "assault" })]]);
  });

  it("shows what a loss paid and the lost perk before the next step", () => {
    const { onNavigate } = renderArena({
      roguelike: { ...run, offer: ["assault"], lastMatch: lost },
      matchId: "match",
    });
    expect(screen.getByText(/^You lost the perk/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Choose the next perk" }));
    expect(onNavigate).toHaveBeenCalledWith({ section: "roguelike" });
  });

  it("counts the wins that open the next boosters and services", () => {
    renderArena({ roguelike: run, saved: { victories: [], arenaWins: 1 } });
    const next = within(screen.getByText("Win 1 more to open:").parentElement!);
    expect(next.getAllByRole("listitem").map(({ textContent }) => textContent)).toEqual(["Missions", "BT6 and EX1"]);
  });

  it.each([
    [{ won: true, stake: "full" }, 2, true],
    [{ won: true, stake: "full" }, 3, false],
    [{ won: true, stake: "none" }, 2, false],
    [{ won: false, stake: "full" }, 2, false],
  ] as const)(
    "shows what the last win opened only after the win that opened it: %o with %i",
    (match, arenaWins, isNew) => {
      renderArena({
        roguelike: { ...run, lastMatch: { ...lost, lostPerk: null, ...match } },
        saved: { victories: [], arenaWins },
        matchId: "match",
      });
      expect(screen.queryByText("BT6 and EX1") !== null).toBe(isNew);
    },
  );

  it("shows only the prize of the next win and keeps the rest in the prize list", () => {
    renderArena({ roguelike: run });
    const findBits = (wins: number) =>
      getRoguelikePrize({ run: { wins, fullGames: 3 }, victories: profile.victories }).bits.toLocaleString("en");
    expect(screen.getByText("Prize with 1 more win")).toBeTruthy();
    expect(screen.getByText(`+${findBits(2)}`)).toBeTruthy();
    expect(screen.queryByText(`+${findBits(1)}`)).toBeNull();
    expect(screen.queryByText(/^Each match pays too/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "All prizes" }));
    const dialog = within(screen.getByRole("dialog"));
    const rows = dialog.getAllByRole("listitem").filter((row) => row.closest("ol") === row.parentElement);
    expect(rows).toHaveLength(6);
    for (const [wins, row] of rows.entries()) {
      expect(row.textContent).toContain(`+${findBits(wins)}`);
    }
    expect(rows[1]!.getAttribute("aria-current")).toBe("true");
    expect(dialog.getByText("Each match pays too: win 500 Bits, loss 250 Bits.")).toBeTruthy();
    expect(dialog.getByText("With no wins, finish 3 matches to get the full prize.")).toBeTruthy();
  });

  it("shows the smaller prize of a run that stops early before the player confirms", () => {
    renderArena({ roguelike: { ...run, wins: 0, fullGames: 1 } });
    const early = getRoguelikePrize({ run: { wins: 0, fullGames: 1 }, victories: profile.victories });
    expect(early.packs).toBe(0);
    fireEvent.click(screen.getByRole("button", { name: "End run" }));
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByText(`+${early.bits.toLocaleString("en")}`)).toBeTruthy();
    expect(dialog.queryByText(/booster/i)).toBeNull();
  });

  it("claims the prize of a finished run", async () => {
    const { getRequests } = renderArena({ roguelike: { ...run, status: "finished", hearts: 0 } });
    expect(screen.queryByRole("button", { name: "Find a rival" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Take the prize" }));
    await waitFor(() => expect(getRequests()).toHaveLength(1));
    expect(getRequests()[0]?.[0]).toBe("claim");
  });

  it.each([
    [{}, false],
    [{ st1: 1 }, true],
  ])("offers to open boosters only when the prize has them: %o", (packs: Record<string, number>, hasBoosters) => {
    render(
      <I18nProvider>
        <RoguelikePrize
          prize={{ ...prize, packs }}
          wins={0}
          busy={false}
          onStart={vi.fn<() => void>()}
          onNavigate={vi.fn<() => void>()}
        />
      </I18nProvider>,
    );
    expect(screen.queryByRole("button", { name: "Open boosters" }) !== null).toBe(hasBoosters);
    expect(screen.getByRole("button", { name: "Start another run" })).toBeTruthy();
  });

  it("closes a run with no finished match in one step", async () => {
    const { getRequests } = renderArena({ roguelike: { ...run, wins: 0, fullGames: 0 } });
    fireEvent.click(screen.getByRole("button", { name: "End run" }));
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByText("You have not finished a match yet, so there is no prize.")).toBeTruthy();
    fireEvent.click(dialog.getByRole("button", { name: "End run" }));
    await waitFor(() => expect(getRequests()).toHaveLength(2));
    expect(getRequests().map(([path]) => path)).toEqual(["retire", "claim"]);
  });
});
