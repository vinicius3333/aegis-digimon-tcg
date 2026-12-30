import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { CareerLeagueRules } from "@/career/league/CareerLeagueRules";
import { I18nProvider } from "@/i18n/I18nProvider";

afterEach(cleanup);

it("tells what a win and a loss pay, and how often the same player pays", () => {
  render(
    <I18nProvider>
      <CareerLeagueRules onClose={() => {}} />
    </I18nProvider>,
  );
  const rows = within(screen.getByRole("dialog", { name: "Rules and rewards" })).getAllByRole("listitem");
  expect(rows.map((row) => row.textContent)).toEqual([
    "Win: 3,000 Bits and 1 booster for your Journey collection.",
    "Loss or draw: 1,000 Bits from turn 4.",
    "Up to 3 rewards against the same player in 24 hours.",
  ]);
});
