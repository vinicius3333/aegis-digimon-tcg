import { careerAreas } from "@aegis/shared/career/careerAreas";
import { careerRegions } from "@aegis/shared/career/careerRegions";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerNextUnlock } from "@/career/shop/CareerNextUnlock";
import { I18nProvider } from "@/i18n/I18nProvider";

afterEach(cleanup);

function renderUnlock(victories: string[], arenaWins = 0) {
  const onNavigate = vi.fn<(route: CareerRoute) => void>();
  render(<CareerNextUnlock profile={{ victories, arenaWins }} onNavigate={onNavigate} />, { wrapper: I18nProvider });
  return { onNavigate };
}

function winRegions(count: number): string[] {
  return careerAreas.slice(0, count).flatMap(({ foes }) => foes.map(({ id }) => id));
}

it("names the sets of the next region and opens the next rival there", () => {
  const { onNavigate } = renderUnlock([...winRegions(1), "drimogemon"]);
  fireEvent.click(
    screen.getByRole("button", { name: "Next: clear Drill Tunnel or win 2 more in the Arena BT7 BT8 EX2" }),
  );
  expect(onNavigate).toHaveBeenCalledExactlyOnceWith({ section: "fight", id: "meteormon" });
});

it("previews the next starter decks instead of unrelated boosters on the starter shelf", () => {
  render(
    <CareerNextUnlock
      profile={{ victories: [], arenaWins: 0 }}
      showStarters
      onNavigate={vi.fn<(route: CareerRoute) => void>()}
    />,
    {
      wrapper: I18nProvider,
    },
  );
  expect(screen.getByText("ST-7")).toBeTruthy();
  expect(screen.getByText("ST-8")).toBeTruthy();
  expect(screen.queryByText("BT6")).toBeNull();
});

it("skips regions without a new starter and links to the next playable fight", () => {
  const onNavigate = vi.fn<(route: CareerRoute) => void>();
  render(
    <CareerNextUnlock profile={{ victories: winRegions(8), arenaWins: 0 }} showStarters onNavigate={onNavigate} />,
    {
      wrapper: I18nProvider,
    },
  );
  expect(
    screen.getByRole("button", {
      name: /^Keep playing Journey to unlock more decks\. or win \d+ more in the Arena ST-22$/,
    }),
  ).toBeTruthy();
  fireEvent.click(screen.getByText("ST-22"));
  expect(onNavigate).toHaveBeenCalledWith({ section: "fight", id: "omnimon" });
});

it("shows three sets and counts the others", () => {
  const { opens } = careerRegions[4]!;
  renderUnlock(winRegions(4));
  expect(opens).toHaveLength(4);
  expect(screen.getAllByRole("presentation").filter((image) => image.matches(".career-shelf__sets img"))).toHaveLength(
    3,
  );
  expect(screen.getByText("+1")).toBeTruthy();
});

it("keeps the next boss hidden after the Journey", () => {
  const { onNavigate } = renderUnlock(winRegions(careerRegions.length));
  const { foes, opens } = careerAreas[careerRegions.length]!;
  fireEvent.click(
    screen.getByRole("button", {
      name: `Keep playing Journey to unlock more boosters. or win 2 more in the Arena ${opens.join(" ")}`,
    }),
  );
  expect(onNavigate).toHaveBeenCalledExactlyOnceWith({ section: "fight", id: foes[0]!.id });
});

it("names the sets that come after the ones the Arena opened", () => {
  const { onNavigate } = renderUnlock([], 3);
  fireEvent.click(screen.getByRole("button", { name: /or win 1 more in the Arena BT7 BT8 EX2$/ }));
  expect(onNavigate).toHaveBeenCalledExactlyOnceWith({ section: "fight", id: careerRegions[0]!.foes[0]!.id });
});

it("shows nothing when every region is clear", () => {
  renderUnlock(winRegions(careerAreas.length));
  expect(screen.queryByRole("button")).toBeNull();
});

it("links the last starter decks to the remaining optional fight", () => {
  const victories = winRegions(careerAreas.length).filter((id) => id !== "etemon");
  const onNavigate = vi.fn<(route: CareerRoute) => void>();
  render(<CareerNextUnlock profile={{ victories, arenaWins: 0 }} showStarters onNavigate={onNavigate} />, {
    wrapper: I18nProvider,
  });
  expect(screen.getByText("ST-25")).toBeTruthy();
  fireEvent.click(screen.getByText("ST-26"));
  expect(onNavigate).toHaveBeenCalledExactlyOnceWith({ section: "fight", id: "etemon" });
});
