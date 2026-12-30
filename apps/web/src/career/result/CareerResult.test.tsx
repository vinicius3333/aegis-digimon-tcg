import { careerAreas } from "@aegis/shared/career/careerAreas";
import { careerBackDimension } from "@aegis/shared/career/careerBackDimension";
import type { CareerBattleReward, CareerProfile } from "@aegis/shared/career/CareerContracts";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerResult } from "@/career/result/CareerResult";
import { en } from "@/i18n/en";
import { I18nProvider } from "@/i18n/I18nProvider";

const earlyLoss = "Turn 4+ losses pay 50 Bits.";

function renderResult(reward: Partial<CareerBattleReward>, victories: string[] = []) {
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
    mergedSeason: null,
    lastMatch: null,
    challenges: [],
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
  };
  render(
    <I18nProvider>
      <CareerResult
        matchId="match"
        profile={profile}
        busy={false}
        onReload={async () => {}}
        onNavigate={onNavigate}
        onChooseCard={() => {}}
      />
    </I18nProvider>,
  );
  return { onNavigate };
}

function showUnlocks() {
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
}

afterEach(cleanup);

describe("the picture on the result page", () => {
  const readStill = (title: string) =>
    screen
      .getByRole("heading", { name: title })
      .closest<HTMLElement>(".career-scene")!
      .style.getPropertyValue("--career-still");

  it.each([
    ["greymon", "native-forest", "result"],
    ["kunemon", "native-forest", "native-forest"],
    ["machinedramon", "mount-infinity", "mount-infinity"],
  ])("keeps %s on the stage of the fight, then shows the place the rival moved into", (foeId, region, place) => {
    renderResult({ foeId, won: true, firstWin: true, bits: 50 });
    expect(readStill("You won!")).toContain(`/career-trail/regions/${region}`);
    showUnlocks();
    expect(readStill("Unlocked")).toContain(`/career-trail/city/${place}.webp`);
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
    const details = screen.getByRole("button", { name: "Details", expanded: false });
    const list = document.getElementById(details.getAttribute("aria-controls")!)!;
    expect(list.hidden).toBe(true);
    fireEvent.click(details);
    expect(list.hidden).toBe(false);
    expect(within(list).getByText(earlyLoss)).toBeTruthy();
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
    const card = within(screen.getByRole("region", { name: "Unlocked" }));
    expect(card.getByText("Greymon moved in")).toBeTruthy();
    expect(card.getByText("Future wins earn an extra 50 Bits and 100 Data.")).toBeTruthy();
    const unlocks = card.getAllByRole("listitem");
    expect(unlocks.length).toBeGreaterThan(1);
    expect(unlocks.every((unlock) => unlock.textContent)).toBe(true);
  });

  it("keeps the final sets locked if an optional rival is still unbeaten", () => {
    const victories = careerAreas.flatMap(({ foes }) => foes.map(({ id }) => id)).filter((id) => id !== "etemon");
    renderResult({ foeId: "susanoomon", won: true, firstWin: true }, victories);
    showUnlocks();
    expect(screen.queryByText(/EX13/)).toBeNull();
    expect(screen.queryByText("Ranked")).toBeNull();
  });

  it.each(["susanoomon", "etemon"])("announces Ranked and the last sets when %s is the last rival", (foeId) => {
    const victories = careerAreas.flatMap(({ foes }) => foes.map(({ id }) => id));
    renderResult({ foeId, won: true, firstWin: true }, victories);
    showUnlocks();
    const card = within(screen.getByRole("region", { name: "Unlocked" }));
    expect(card.getByText("Ranked")).toBeTruthy();
    expect(card.getByText(/EX13/)).toBeTruthy();
    expect(card.getByText("Journey complete! Each Journey win now earns 2,500 Bits and 12,000 Data.")).toBeTruthy();
    expect(card.queryByText(/Future wins earn an extra/)).toBeNull();
  });

  it("shows the actual Data payout on rematches without announcing a new bonus", () => {
    renderResult({ foeId: "greymon", won: true, bits: 250, data: 100 }, ["greymon"]);
    expect(screen.getByText("100 Data")).toBeTruthy();
    expect(screen.queryByText(/Future wins/)).toBeNull();
  });

  it("separates the rematch payout from daily mission Bits without double counting them", () => {
    renderResult({ won: true, bits: 2600, missionBits: 100, data: 12000 });
    expect(screen.getByText("2,600 Bits")).toBeTruthy();
    expect(screen.getByText("12,000 Data")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Details" }));
    expect(screen.getByText("2,500 Bits")).toBeTruthy();
    expect(screen.getByText("+100 Bits")).toBeTruthy();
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
