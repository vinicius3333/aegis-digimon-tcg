import { CareerShopStarter } from "@aegis/shared/career/CareerShopStarter";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { CareerStarterOpening } from "@/career/start/CareerStarterOpening";
import { motionPreference } from "@/design/motion/motionPreference";
import { I18nProvider } from "@/i18n/I18nProvider";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("has a known cover and known cards for every starter", () => {
  for (const product of Object.values(CareerShopStarter)) {
    const ids = new Set<string>(product.main.map(([id]) => id));
    expect(ids.has(product.aceCardId)).toBe(true);
    for (const [id] of [...product.main, ...product.eggs]) {
      expect(getCardDefinition(id)?.cardId).toBe(id);
    }
  }
});

it("uses the booster reveal and opens the full list with deck quantities and first-time cards", () => {
  vi.spyOn(motionPreference, "useReduced").mockReturnValue(false);
  const { main, eggs, aceCardId } = CareerShopStarter.AGUMON;
  const owned = { ...Object.fromEntries([...main, ...eggs]), [aceCardId]: 3 };
  const onClose = vi.fn<() => void>();
  render(<CareerStarterOpening scope="journey" product={CareerShopStarter.AGUMON} owned={owned} onClose={onClose} />, {
    wrapper: I18nProvider,
  });
  expect(screen.getByRole("heading", { name: /Gaia Red/ })).toBeTruthy();
  expect(screen.queryByRole("dialog")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Open deck" }));
  expect(screen.getByRole("button", { name: "Next card" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Reveal all" }));
  expect(screen.getByText("Main deck · 50")).toBeTruthy();
  expect(screen.getByText("Digi-Egg deck · 4")).toBeTruthy();
  expect(screen.getAllByRole("listitem")).toHaveLength(main.length + eggs.length);
  expect(screen.getAllByText("New card")).toHaveLength(main.length + eggs.length - 1);
  const ace = screen.getByRole("button", { name: /ST1-11/ }).closest("li")!;
  expect(ace.textContent).toBe("×2");
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  expect(onClose).toHaveBeenCalledOnce();
});

it.each([
  ["league", 1],
  ["journey", 4],
] as const)("shows the correct Hammer Spark count in the %s starter", (scope, count) => {
  vi.spyOn(motionPreference, "useReduced").mockReturnValue(true);
  render(
    <CareerStarterOpening scope={scope} product={CareerShopStarter.GABUMON} owned={{}} isReplay onClose={() => {}} />,
    { wrapper: I18nProvider },
  );
  expect(screen.getByRole("button", { name: /ST2-13/ }).closest("li")!.textContent).toBe(`×${count}`);
  expect(screen.getByText("Main deck · 50")).toBeTruthy();
});

it("goes straight to the cards on reduced motion and never marks replays as new", () => {
  vi.spyOn(motionPreference, "useReduced").mockReturnValue(true);
  render(
    <CareerStarterOpening
      scope="journey"
      product={CareerShopStarter.GABUMON}
      owned={{ "ST2-01": 4 }}
      isReplay
      onClose={() => {}}
    />,
    { wrapper: I18nProvider },
  );
  expect(screen.queryByText("Skip animation")).toBeNull();
  expect(screen.getByRole("combobox", { name: "Sort" })).toBeTruthy();
  expect(screen.queryByText("New card")).toBeNull();
  expect(screen.getByRole("button", { name: /ST2-01/ })).toBeTruthy();
});
