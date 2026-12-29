import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { CareerArena } from "@/career/arena/CareerArena";
import { careerLastRivalPreference } from "@/career/careerLastRivalPreference";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { I18nProvider } from "@/i18n/I18nProvider";

function renderArena() {
  const onNavigate = vi.fn<(route: CareerRoute) => void>();
  const profile = { victories: ["agumon", "palmon", "kunemon", "greymon"], goals: ["palmon"] } as unknown;
  render(
    <I18nProvider>
      <CareerArena profile={profile as CareerProfile} onNavigate={onNavigate} />
    </I18nProvider>,
  );
  return onNavigate;
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

it("offers a rematch with the last rival fought", () => {
  careerLastRivalPreference.save("palmon");
  const onNavigate = renderArena();
  expect(screen.getByRole("heading", { name: "Palmon" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Rematch" }));
  expect(onNavigate).toHaveBeenCalledExactlyOnceWith({ section: CareerSection.FIGHT.value, id: "palmon" });
});

it("starts with the newest win when no fight is known, and lets the player pick another rival", () => {
  renderArena();
  expect(screen.getByRole("heading", { name: "Greymon" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /^1-1 Agumon/ }));
  expect(screen.getByRole("heading", { name: "Agumon" })).toBeTruthy();
});
