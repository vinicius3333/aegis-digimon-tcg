import { careerBackDimension } from "@aegis/shared/career/careerBackDimension";
import { careerRegions } from "@aegis/shared/career/careerRegions";
import type { CareerSummary } from "@aegis/shared/career/CareerContracts";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { careerSummary } from "@/home/careerSummary.fixture";
import { HomeCareerCard } from "@/home/HomeCareerCard";
import { I18nProvider } from "@/i18n/I18nProvider";

const loadCareer = vi.fn<() => Promise<unknown>>();

vi.mock("@/career/careerApi", () => ({ careerApi: { load: () => loadCareer() } }));

const foeIds = careerRegions.flatMap((region) => region.foes.map((foe) => foe.id));
const bosses = careerBackDimension.flatMap((region) => region.foes);
const victories = [...foeIds, ...bosses.map(({ id }) => id)];

function renderCard(summary: Partial<CareerSummary> = {}) {
  const { container } = render(
    <I18nProvider>
      <HomeCareerCard
        summary={{ ...careerSummary, ...summary }}
        onOpen={() => {}}
        onOpenBoosters={() => {}}
        onHide={() => {}}
      />
    </I18nProvider>,
  );
  return {
    getArt: () =>
      container
        .querySelector(".home-career-card__scene img")
        ?.getAttribute("src")
        ?.match(/card-images\/([A-Z0-9]+-\d+)/)?.[1],
    getScene: () =>
      container.querySelector<HTMLElement>(".home-career-card__scene")!.style.getPropertyValue("--home-career-scene"),
    getItems: () => [...container.querySelectorAll(".home-career-card__items li")].map((item) => item.textContent),
  };
}

beforeEach(() => {
  localStorage.clear();
  loadCareer.mockReset();
});

afterEach(cleanup);

describe("the compact career card", () => {
  it("shows the partner, the next rival and the default items", () => {
    const { getArt, getItems } = renderCard();
    expect(getArt()).toBe("ST1-03");
    expect(screen.getByText("Next: Palmon (Native Forest)")).toBeTruthy();
    expect(screen.getByText(`1/${foeIds.length} won`)).toBeTruthy();
    expect(getItems()).toEqual(["3Open", "Win 3 fights: 2/3, +100 Bits2/3+100 Bits"]);
  });

  it.each<[string, Partial<CareerSummary>, string]>([
    ["Ranked", { league: null }, "All sets"],
    ["boosters", { packCount: 0 }, "Open"],
    ["missions that are not open yet", { missions: [] }, "+100 Bits"],
    ["missions that are all done", { missions: [{ mission: "first-win", progress: 1, paid: true }] }, "+100 Bits"],
  ])("gives no space to %s when there is nothing to show", (_case, summary, text) => {
    const { getItems } = renderCard({ victories, ...summary });
    expect(getItems()).toHaveLength(2);
    expect(screen.queryByText(text)).toBeNull();
  });

  it("uses the current format even for cached early-set decks after all victories", () => {
    const { getItems } = renderCard({ victories });
    expect(getItems()).toContain("Ranked, All sets, 1,012 PointsAll sets1,012 Points");
  });

  it("leads from the finished journey to the first boss of the Back Dimension", () => {
    renderCard({ victories: foeIds });
    expect(screen.getByText(`Next: ${bosses[0]!.name} (Back Dimension)`)).toBeTruthy();
    expect(screen.getByText(`Back Dimension: 0/${bosses.length} won`)).toBeTruthy();
  });

  it("shows the finished career", () => {
    renderCard({ victories });
    expect(screen.getByText("Every boss is beaten. Ranked is open.")).toBeTruthy();
  });

  it.each([
    [0, "stage-new"],
    [15, "stage-middle"],
    [foeIds.length, "stage-complete"],
  ])("shows the city as it stands after %i wins", (count, stage) => {
    expect(renderCard({ victories: foeIds.slice(0, count) }).getScene()).toContain(`/${stage}.webp`);
  });

  it("remembers the items the player turns on and off", () => {
    renderCard();
    fireEvent.click(screen.getByRole("button", { name: "Customize" }));
    fireEvent.click(screen.getByRole("switch", { name: "Bits and Data" }));
    fireEvent.click(screen.getByRole("switch", { name: "Ranked" }));
    cleanup();
    expect(renderCard().getItems()).toEqual([
      "3Open",
      "Win 3 fights: 2/3, +100 Bits2/3+100 Bits",
      "1,250 Bits, 40 Data1,25040",
    ]);
  });

  it("offers only owned cards as art and remembers the choice", async () => {
    loadCareer.mockResolvedValue({ profile: { collection: { cards: { "BT5-086": 1, "BT4-010": 0 } } } });
    renderCard();
    fireEvent.click(screen.getByRole("button", { name: "Customize" }));
    expect(loadCareer).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Pick a card" }));
    const picker = await screen.findByRole("dialog", { name: "Pick a card" });
    expect(within(picker).queryByRole("button", { name: /BT4-010/ })).toBeNull();
    fireEvent.click(within(picker).getByRole("button", { name: /BT5-086/ }));
    cleanup();
    expect(renderCard().getArt()).toBe("BT5-086");

    fireEvent.click(screen.getByRole("button", { name: "Customize" }));
    fireEvent.click(screen.getByRole("button", { name: "Pick a card" }));
    fireEvent.click(
      within(await screen.findByRole("dialog", { name: "Pick a card" })).getByRole("button", { name: /ST1-03/ }),
    );
    cleanup();
    expect(renderCard().getArt()).toBe("ST1-03");
  });

  it("says so when the owned cards cannot be read", async () => {
    loadCareer.mockRejectedValue(new Error("offline"));
    renderCard();
    fireEvent.click(screen.getByRole("button", { name: "Customize" }));
    fireEvent.click(screen.getByRole("button", { name: "Pick a card" }));
    expect(await screen.findByText("Action failed. Try again.")).toBeTruthy();
  });

  it("falls back to the default items when the saved choice is broken", () => {
    localStorage.setItem("aegis.home-career.card", '{"items":"constructor","cardId":7}');
    const { getArt, getItems } = renderCard({ victories });
    expect(getItems()).toHaveLength(3);
    expect(getArt()).toBe("ST1-03");
  });
});
