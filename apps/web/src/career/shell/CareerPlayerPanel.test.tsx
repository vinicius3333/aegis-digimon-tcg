import { careerBackDimension } from "@aegis/shared/career/careerBackDimension";
import { careerRegions } from "@aegis/shared/career/careerRegions";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { accountApi } from "@/account/client";
import { CareerPlayerPanel } from "@/career/shell/CareerPlayerPanel";
import { I18nProvider } from "@/i18n/I18nProvider";

afterEach(cleanup);

const player = { name: "Mimi", color: "Black", shards: 0 };

it("names the current area next to the count when the Journey gives way to the Back Dimension", () => {
  const journey = careerRegions.flatMap((region) => region.foes.map(({ id }) => id));
  const bosses = careerBackDimension.flatMap((region) => region.foes.map(({ id }) => id));
  const panel = (victories: string[]) => (
    <I18nProvider>
      <CareerPlayerPanel player={player} victories={victories} />
    </I18nProvider>
  );
  const { rerender } = render(panel(journey.slice(0, 1)));
  expect(screen.getByText("M")).toBeTruthy();
  expect(screen.getByText("Journey")).toBeTruthy();
  expect(screen.getByText(`1/${journey.length}`)).toBeTruthy();
  expect(screen.getByRole("progressbar", { name: /Journey/ }).getAttribute("aria-valuenow")).toBe("1");

  rerender(panel(journey));
  expect(screen.getByText("Back Dimension")).toBeTruthy();
  expect(screen.getByText(`0/${bosses.length}`)).toBeTruthy();
  const bar = screen.getByRole("progressbar", { name: /Back Dimension/ });
  expect(bar.getAttribute("aria-valuenow")).toBe("0");
  expect(bar.getAttribute("aria-valuemax")).toBe(String(bosses.length));

  rerender(panel([...journey, bosses[0]!]));
  expect(screen.getByText(`1/${bosses.length}`)).toBeTruthy();
  expect(bar.getAttribute("aria-valuenow")).toBe("1");
});

it("falls back to the player's initials when a profile image is unavailable", () => {
  const avatarUrl = "/account/avatar/test/image?v=2";
  const { container } = render(
    <I18nProvider>
      <CareerPlayerPanel player={{ ...player, name: "Long Player", avatarUrl }} victories={[]} />
    </I18nProvider>,
  );
  const portrait = container.querySelector("img")!;
  expect(portrait.getAttribute("src")).toBe(accountApi.base + avatarUrl);
  fireEvent.error(portrait);
  expect(screen.getByText("LP")).toBeTruthy();
  expect(screen.getByText("Long Player")).toBeTruthy();
});
