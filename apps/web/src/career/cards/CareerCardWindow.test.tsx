import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { CareerCardWindow } from "@/career/cards/CareerCardWindow";
import { I18nProvider } from "@/i18n/I18nProvider";

afterEach(cleanup);

it("separates the digivolution cost from a timing and distinguishes names and limits", () => {
  const { container } = render(<CareerCardWindow cardId="BT9-016" copies={1} onClose={() => undefined} />, {
    wrapper: I18nProvider,
  });
  const effect = container.querySelector(".career-card-window__effect p")!;
  expect(effect.textContent).toContain("[WarGreymon]\n[All Turns]");
  expect(effect.textContent).toContain("\n[End of Attack][Once Per Turn]");
  expect(effect.querySelector('[data-marker="reference"]')?.textContent).toBe("[WarGreymon]");
  expect(effect.querySelector('[data-marker="limit"]')?.textContent).toBe("[Once Per Turn]");
  expect(effect.querySelector('[data-marker="timing"]')?.textContent).toBe("[All Turns]");
});

it("labels promotional cards with their rarity", () => {
  render(<CareerCardWindow cardId="P-001" copies={1} onClose={() => undefined} />, { wrapper: I18nProvider });
  expect(screen.getByText("Promo")).toBeTruthy();
});

it("enlarges the card on a click and closes only the enlarged card with Escape", () => {
  const close = vi.fn<() => void>();
  render(<CareerCardWindow cardId="BT5-082" copies={2} onClose={close} />, { wrapper: I18nProvider });
  expect(screen.getAllByRole("dialog")).toHaveLength(1);

  fireEvent.click(screen.getByRole("button", { name: "Enlarge card" }));
  const enlarged = screen.getAllByRole("dialog").at(-1)!;
  expect(enlarged.className).toContain("career-card-zoom");

  fireEvent.keyDown(enlarged, { key: "Escape" });
  expect(screen.getAllByRole("dialog")).toHaveLength(1);
  expect(close).not.toHaveBeenCalled();
});

it("sizes the card by the width of its own picture", () => {
  const { container } = render(<CareerCardWindow cardId="BT20-001" copies={1} onClose={() => undefined} />, {
    wrapper: I18nProvider,
  });
  const dialog = container.querySelector<HTMLElement>("[role=dialog]")!;
  expect(dialog.style.getPropertyValue("--picture-width")).toBe("430px");

  const picture = container.querySelector<HTMLImageElement>(".career-card-window__card img")!;
  Object.defineProperty(picture, "naturalWidth", { value: 868 });
  fireEvent.load(picture);
  expect(dialog.style.getPropertyValue("--picture-width")).toBe("868px");
});

it("gives the foil of its rarity to the card", () => {
  const { container } = render(<CareerCardWindow cardId="BT5-082" copies={1} onClose={() => undefined} />, {
    wrapper: I18nProvider,
  });
  expect(container.querySelector(".career-foil")?.getAttribute("data-finish")).toBe("starlight");
});
