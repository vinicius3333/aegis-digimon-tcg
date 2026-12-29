import { accountApi } from "@/account/client";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { CareerStandings } from "@/career/league/CareerStandings";
import { I18nProvider } from "@/i18n/I18nProvider";

afterEach(cleanup);

it.each([
  [2, null],
  [80, "bottom"],
])("marks the gap above the own row only when it stands far below: place %i", (place, gapSide) => {
  const score = { rating: 1000, wins: 1, losses: 1 };
  render(
    <I18nProvider>
      <CareerStandings
        season={1}
        endsAt={Date.now()}
        standings={[
          { ...score, place: 1, displayName: "First", isSelf: false },
          { ...score, place, displayName: "Own", isSelf: true },
        ]}
      />
    </I18nProvider>,
  );
  expect(document.querySelector("[aria-current]")!.getAttribute("data-pinned")).toBe(gapSide);
  expect(screen.getByText(`You #${place}`)).toBeTruthy();
});

it.each([1, 3, 4, 5])("shows each player once and marks the current player at place %i", (own) => {
  const standings = Array.from({ length: 5 }, (_, index) => ({
    displayName: `Player ${index + 1}`,
    place: index + 1,
    rating: 1000 - index,
    wins: 5 - index,
    losses: index,
    isSelf: index + 1 === own,
  }));
  render(
    <I18nProvider>
      <CareerStandings season={1} endsAt={Date.now()} standings={standings} />
    </I18nProvider>,
  );
  const [podium, list] = screen.getAllByRole("list");
  expect(
    within(podium!)
      .getAllByRole("listitem")
      .map((row) => row.getAttribute("value")),
  ).toEqual(["1", "2", "3"]);
  expect(
    within(list!)
      .getAllByRole("listitem")
      .map((row) => row.getAttribute("value")),
  ).toEqual(["4", "5"]);
  const current = screen.getByRole("listitem", { current: true });
  expect(within(current).getByText(`Player ${own}`)).toBeTruthy();
  expect(within(current).getByText(`${6 - own} W · ${own - 1} L`)).toBeTruthy();
  expect(screen.getByText(`You #${own}`)).toBeTruthy();
});

it("shows an empty season without placeholders for the leaders", () => {
  render(
    <I18nProvider>
      <CareerStandings season={2} endsAt={Date.now()} standings={[]} />
    </I18nProvider>,
  );
  expect(screen.getByText("Season 2")).toBeTruthy();
  expect(screen.queryByRole("list")).toBeNull();
  expect(screen.queryByText(/You #/)).toBeNull();
});

it("uses each account's portrait with podium frames and the rated frame below the podium", () => {
  const players = [
    { displayName: "Winner", avatarId: "greymon" },
    { displayName: "Photo", avatarUrl: "https://example.test/avatar.png" },
    { displayName: "Initials Only" },
    { displayName: "Upload", avatarUrl: "/account/avatar/test/image?v=2" },
  ] as const;
  const standings = players.map((player, index) => ({
    ...player,
    place: index + 1,
    rating: 1500 - index,
    wins: 1,
    losses: 0,
    isSelf: index === 3,
  }));
  render(
    <I18nProvider>
      <CareerStandings season={1} endsAt={Date.now()} standings={standings} />
    </I18nProvider>,
  );
  const frames = screen.getAllByRole("listitem").map((row) => row.querySelector(".ranked-equipped"));
  expect(frames.map((frame) => frame?.getAttribute("data-tier"))).toEqual(["gold", "silver", "bronze", "platinum"]);
  expect(frames[0]?.querySelector("img")?.getAttribute("src")).toBe("/avatars/digimon-world-1/greymon.png");
  expect(frames[1]?.querySelector("img")?.getAttribute("src")).toBe(players[1].avatarUrl);
  expect(frames[2]?.textContent).toBe("IO");
  expect(frames[3]?.querySelector("img")?.getAttribute("src")).toBe(accountApi.base + players[3].avatarUrl);
  expect(document.querySelector('img[src*="/career-hud/ranks/"]')).toBeNull();
});
