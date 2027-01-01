import { careerAreas } from "@aegis/shared/career/careerAreas";
import { careerBackDimension } from "@aegis/shared/career/careerBackDimension";
import type { CareerBattleReward, CareerProfile } from "@aegis/shared/career/CareerContracts";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { careerDeckPreference } from "@/career/careerDeckPreference";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerResult } from "@/career/result/CareerResult";
import { careerMatchSummaryStore } from "@/career/result/careerMatchSummaryStore";
import { en } from "@/i18n/en";
import { I18nProvider } from "@/i18n/I18nProvider";

const earlyLoss = "Losses from turn 4 onward pay 50 Bits.";

function renderResult(
  reward: Partial<CareerBattleReward>,
  victories: string[] = [],
  changes: Partial<CareerProfile> = {},
) {
  const onNavigate = vi.fn<(route: CareerRoute) => void>();
  const profile: CareerProfile = {
    starters: ["agumon"],
    bits: 0,
    data: 0,
    victories,
    goals: [],
    collection: { cards: {}, packs: {}, decks: [] },
    missions: [],
    choice: null,
    lastMatch: null,
    challenges: [],
    roguelike: null,
    lastReward: {
      matchId: "match",
      foeId: "agumon",
      won: false,
      firstWin: false,
      goalMet: false,
      bits: 0,
      packs: {},
      ...reward,
    },
    ...changes,
  };
  render(
    <I18nProvider>
      <CareerResult
        matchId="match"
        profile={profile}
        busy={false}
        onReload={async () => {}}
        onNavigate={onNavigate}
        onChoosePacks={async () => true}
        onOpenPacks={() => {}}
      />
    </I18nProvider>,
  );
  return { onNavigate };
}

function showUnlocks() {
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
});

describe("the picture on the result page", () => {
  const readStill = (title: string) =>
    screen
      .getByRole("heading", { name: title })
      .closest<HTMLElement>(".career-scene")!
      .style.getPropertyValue("--career-still");

  it.each([
    ["greymon", "native-forest", "result", "Region cleared! Native Forest"],
    ["kunemon", "native-forest", "native-forest", "Kunemon moved in"],
    ["machinedramon", "mount-infinity", "mount-infinity", "Region cleared! Mount Infinity"],
  ])("keeps %s on the stage of the fight, then shows the place the rival moved into", (foeId, region, place, title) => {
    renderResult({ foeId, won: true, firstWin: true, bits: 50 });
    expect(readStill("You won!")).toContain(`/career-trail/regions/${region}`);
    showUnlocks();
    expect(readStill(title)).toContain(`/career-trail/city/${place}.webp`);
  });
});

it("does not move a boss of the Back Dimension into the city", () => {
  const { foes } = careerBackDimension[0]!;
  renderResult({ foeId: foes[0]!.id, won: true, firstWin: true, bits: 500 });
  showUnlocks();
  expect(screen.queryByText(`${foes[0]!.name} moved in`)).toBeNull();
  expect(screen.queryByText("Back Dimension")).toBeNull();
});

describe("the page after a lost fight", () => {
  it("explains why a loss in the first turns paid nothing", () => {
    renderResult({});
    expect(screen.getByRole("heading", { name: "You lost" })).toBeTruthy();
    expect(screen.getByText(earlyLoss)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Details" })).toBeNull();
  });

  it("goes straight back to fight prep", () => {
    const { onNavigate } = renderResult({});
    fireEvent.click(screen.getByRole("button", { name: "Rematch" }));
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith({ section: "fight", id: "agumon" });
  });

  it("offers the deck editor beside the rematch", () => {
    const { onNavigate } = renderResult({});
    fireEvent.click(screen.getByRole("button", { name: "Edit deck" }));
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith({ section: "decks", id: undefined });
  });

  it("suggests the sealed boosters first", () => {
    const { onNavigate } = renderResult({}, ["agumon"], { collection: { cards: {}, packs: { BT5: 2 }, decks: [] } });
    expect(screen.getByText("You have sealed boosters. Open them to strengthen your deck.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Open boosters" }));
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith({ section: "boosters" });
  });

  it("suggests the deck of the last beaten rival, and goes back to the fight with it", () => {
    const { onNavigate } = renderResult({ foeId: "kunemon" }, ["agumon"]);
    expect(screen.getByText("Try Agumon's deck. You already unlocked it.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Use deck" }));
    expect(careerDeckPreference.read()).toBe("loan:agumon");
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith({ section: "fight", id: "kunemon" });
  });

  it("repeats what the rival does when there is nothing else to try", () => {
    renderResult({});
    expect(screen.getByText(en["career.rival.agumon.hint"])).toBeTruthy();
  });

  it("lists the Bits of a longer fight", () => {
    renderResult({ bits: 50 });
    expect(screen.getByText("50 Bits")).toBeTruthy();
    expect(screen.queryByText(earlyLoss)).toBeNull();
  });
});

describe("the unlocks after a win", () => {
  it("shows the reward first and then one row for every unlock", () => {
    renderResult({ foeId: "greymon", won: true, firstWin: true, bits: 500 }, ["greymon"]);
    expect(within(screen.getByRole("region", { name: "You won!" })).getByText("500 Bits")).toBeTruthy();
    expect(screen.queryByText("Greymon moved in")).toBeNull();
    showUnlocks();
    const card = within(screen.getByRole("region", { name: "Region cleared! Native Forest" }));
    expect(card.getByText("Rivals in this region and later ones now pay 50 more Bits and 100 more Data.")).toBeTruthy();
    const unlocks = card.getAllByRole("listitem");
    expect(unlocks.length).toBeGreaterThan(1);
    expect(unlocks.every((unlock) => unlock.textContent)).toBe(true);
  });

  it("keeps the final sets locked if an optional rival is still unbeaten", () => {
    const victories = careerAreas.flatMap(({ foes }) => foes.map(({ id }) => id)).filter((id) => id !== "etemon");
    renderResult({ foeId: "susanoomon", won: true, firstWin: true }, victories);
    showUnlocks();
    expect(screen.queryByText(/EX13/)).toBeNull();
  });

  it.each(["susanoomon", "etemon"])("announces the last sets when %s is the last rival", (foeId) => {
    const victories = careerAreas.flatMap(({ foes }) => foes.map(({ id }) => id));
    renderResult({ foeId, won: true, firstWin: true }, victories);
    showUnlocks();
    const card = within(document.querySelector<HTMLElement>(".career-result__card")!);
    expect(card.getByText(/EX13/)).toBeTruthy();
    expect(card.getByText("Rematches now pay more, up to 1,500 Bits and 3,000 Data for the last boss.")).toBeTruthy();
    expect(card.queryByText(/Rivals in this region and later ones now pay/)).toBeNull();
  });

  it("celebrates the region when its boss falls, even with one rival left behind", () => {
    const { name, foes } = careerAreas[0]!;
    renderResult(
      { foeId: foes.at(-1)!.id, won: true, firstWin: true },
      foes.slice(1).map(({ id }) => id),
    );
    showUnlocks();
    const card = within(screen.getByRole("region", { name: `Region cleared! ${name}` }));
    expect(card.getByText(`${foes.at(-1)!.name} moved in`)).toBeTruthy();
  });

  it("announces the Laboratory once, with its keeper or with the boss that came first", () => {
    const earlier = ["agumon", "palmon", "greymon", "meramon", "tyrannomon"];
    const readNews = (foeId: string, victories: string[]) => {
      renderResult({ foeId, won: true, firstWin: true }, victories);
      showUnlocks();
      const isAnnounced = screen.queryByText("Laboratory") !== null;
      cleanup();
      return isAnnounced;
    };
    expect(readNews("meteormon", [...earlier, "meteormon"])).toBe(true);
    expect(readNews("drimogemon", [...earlier, "meteormon", "drimogemon"])).toBe(false);
    expect(readNews("drimogemon", [...earlier, "drimogemon"])).toBe(true);
    expect(readNews("meteormon", [...earlier, "drimogemon", "meteormon"])).toBe(false);
  });

  it("lets the player pick the deck of the beaten rival for the next battle", () => {
    renderResult({ won: true, firstWin: true }, ["agumon"]);
    showUnlocks();
    expect(screen.getByText("You can now use Agumon's deck")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Use deck" }));
    expect(careerDeckPreference.read()).toBe("loan:agumon");
    expect(screen.getByText("Selected for your next battle")).toBeTruthy();
  });

  it("asks for the collection of the boosters before anything else", () => {
    const choice = { foeId: "greymon" };
    renderResult({ foeId: "greymon", won: true, firstWin: true }, ["greymon"], { choice });
    showUnlocks();
    expect(screen.getByText("Greymon left you 5 boosters. You choose the collection.")).toBeTruthy();
    expect(document.querySelectorAll("[data-main]")).toHaveLength(1);
    expect(screen.queryByText("You can now use Greymon's deck")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Choose 5 boosters" }));
    expect(screen.getByRole("dialog", { name: "Choose a collection" })).toBeTruthy();
  });

  it("does not mix the choice of an earlier boss into the unlocks of another rival", () => {
    renderResult({ foeId: "drimogemon", won: true, firstWin: true }, ["greymon", "drimogemon"], {
      choice: { foeId: "greymon" },
    });
    showUnlocks();
    expect(screen.queryByRole("button", { name: "Choose 5 boosters" })).toBeNull();
  });

  it("shows the actual Data payout on rematches without announcing a new bonus", () => {
    renderResult({ foeId: "greymon", won: true, bits: 250, data: 100 }, ["greymon"]);
    expect(screen.getByText("100 Data")).toBeTruthy();
    expect(screen.queryByText(/Rivals in this region and later ones/)).toBeNull();
  });

  it("separates the rematch payout from daily mission Bits without double counting them", () => {
    renderResult({ won: true, bits: 1600, missionBits: 100, data: 3000 });
    expect(screen.getByText("1,600 Bits")).toBeTruthy();
    expect(screen.getByText("3,000 Data")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Details" }));
    expect(screen.getByText("1,500 Bits")).toBeTruthy();
    expect(screen.getByText("+100 Bits")).toBeTruthy();
  });

  it("names the booster of the rival of the day without counting it as the bonus", () => {
    renderResult({ won: true, goalMet: true, bits: 300, packs: { BT1: 1 }, dailyPacks: 1 });
    fireEvent.click(screen.getByRole("button", { name: "Details" }));
    const details = document.querySelector<HTMLElement>(".career-result__details")!;
    expect(details.textContent).toContain("Rival of the day1 booster");
  });

  it("shows the mission a lost fight completed next to the Bits of the loss", () => {
    renderResult({ bits: 250, missionBits: 200 });
    fireEvent.click(screen.getByRole("button", { name: "Details" }));
    expect(within(document.querySelector<HTMLElement>(".career-result__details")!).getByText("You lost")).toBeTruthy();
    expect(screen.getByText("50 Bits")).toBeTruthy();
    expect(screen.getByText("+200 Bits")).toBeTruthy();
  });

  it("shows the decks and numbers of the match it just ended, and not of another match", () => {
    const summary = {
      matchId: "match",
      ownDeckName: "Gaia Red",
      opponentDeckName: "Agumon",
      turnCount: 9,
      durationSeconds: 140,
      opponentBoardCount: 4,
      viewerSecurityCount: 3,
    };
    careerMatchSummaryStore.save(summary);
    renderResult({ won: true, bits: 50 });
    const list = document.querySelector<HTMLElement>(".career-result__details")!;
    expect(list.hidden).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Details" }));
    expect(list.hidden).toBe(false);
    expect([...list.querySelectorAll("strong, dd")].map((node) => node.textContent)).toEqual([
      "Gaia Red",
      "Agumon",
      "9",
      "02:20",
      "4",
      "3",
    ]);
    cleanup();
    careerMatchSummaryStore.save({ ...summary, matchId: "older" });
    renderResult({ won: true, bits: 50 });
    expect(screen.queryByRole("button", { name: "Details" })).toBeNull();
  });

  it("groups received boosters by set including the bonus exactly once", () => {
    renderResult({ won: true, firstWin: true, goalMet: true, bits: 500, packs: { EX9: 2, BT21: 1, EX8: 1 } });
    const tiles = document.querySelectorAll('[data-reward="booster"]');
    expect(tiles).toHaveLength(3);
    expect(screen.getByText("EX9").closest("li")?.dataset.amount).toBe("2");
    expect(screen.getByText("BT21").closest("li")?.querySelector("img")?.src).not.toContain("booster.webp");
    expect(screen.getByText("Includes 1 bonus booster")).toBeTruthy();
  });

  it("opens the boosters it paid", () => {
    const { onNavigate } = renderResult({ won: true, bits: 50, packs: { "BT-01": 1 } });
    fireEvent.click(screen.getByRole("button", { name: "Open boosters" }));
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith({ section: "boosters" });
  });
});

describe("the way on after a win", () => {
  it("leads from the unlocks to the next rival in one press", () => {
    const { onNavigate } = renderResult({ won: true, firstWin: true }, ["agumon"]);
    showUnlocks();
    fireEvent.click(screen.getByRole("button", { name: `Next rival: ${careerAreas[0]!.foes[1]!.name}` }));
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith({ section: "fight", id: careerAreas[0]!.foes[1]!.id });
  });

  it("offers the next rival, one more rematch and the city after a rematch", () => {
    const { onNavigate } = renderResult({ won: true, bits: 50 }, ["agumon"]);
    expect(screen.getByRole("button", { name: /^Next rival/ })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Rematch" }));
    fireEvent.click(screen.getByRole("button", { name: "City" }));
    expect(onNavigate.mock.calls).toEqual([[{ section: "fight", id: "agumon" }], [{ section: "city" }]]);
  });

  it("leads to the Arena after the last rival", () => {
    const { onNavigate } = renderResult(
      { foeId: "susanoomon", won: true, firstWin: true },
      careerAreas.flatMap(({ foes }) => foes.map(({ id }) => id)),
    );
    showUnlocks();
    expect(screen.getByRole("region", { name: "All rivals beaten! Back Dimension" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Next rival/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Enter the Arena" }));
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith({ section: "roguelike" });
  });

  it("shows whether the bonus goal was met", () => {
    renderResult({ won: true, goalMet: true, packs: { BT5: 1 } });
    const goal = document.querySelector<HTMLElement>(".career-result__goal")!;
    expect(goal.dataset.met).toBe("true");
    expect(within(goal).getByText("Includes 1 bonus booster")).toBeTruthy();
  });
});

describe("the voices on the result page", () => {
  const readCard = () => within(document.querySelector<HTMLElement>(".career-result__card")!);

  it.each([
    [true, en["career.rival.agumon.win"]],
    [false, en["career.rival.agumon.loss"]],
  ])("lets the rival speak when won is %s", (won, line) => {
    renderResult({ won });
    expect(readCard().getByText(line)).toBeTruthy();
  });

  it("adds the line of Jijimon when the win brings the fifth resident", () => {
    renderResult({ won: true, firstWin: true }, ["palmon", "kunemon", "greymon", "agumon"]);
    showUnlocks();
    expect(readCard().getByText(en["career.place.residents5"])).toBeTruthy();
  });

  it("keeps Jijimon quiet when a rematch leaves the count as it was", () => {
    renderResult({ won: true }, ["palmon", "kunemon", "greymon", "agumon"]);
    expect(readCard().queryByText(en["career.place.residents5"])).toBeNull();
  });
});
