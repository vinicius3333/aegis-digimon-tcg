// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hoverZoomPreference } from "@/design/hoverZoomPreference";
import { readStylesheet } from "@/game/style/stylesheetSource";
import { I18nProvider } from "../i18n";
import { CardOpenerProvider } from "./cardLinks";
import { RevealShowcase } from "./RevealShowcase";
import type { RevealShowcase as RevealShowcaseModel } from "./match/present/revealShowcases";

const showcase: RevealShowcaseModel = {
  key: 1,
  seat: 1,
  sourceCardId: "BT1-010",
  cards: [{ cardId: "BT1-009", artId: "BT1-009-P1" }, { cardId: "BT1-011" }],
  eventIndices: [0, 1],
};

function renderRow({
  onOpenCard = vi.fn<(cardId: string, artId?: string) => void>(),
  onHoldChange = vi.fn<(held: boolean) => void>(),
  cardDetailOpen = false,
} = {}) {
  const view = (detailOpen: boolean) => (
    <I18nProvider>
      <CardOpenerProvider onOpenCard={onOpenCard}>
        <RevealShowcase showcase={showcase} cardDetailOpen={detailOpen} onHoldChange={onHoldChange} />
      </CardOpenerProvider>
    </I18nProvider>
  );
  const rendered = render(view(cardDetailOpen));
  return { onOpenCard, onHoldChange, rerender: (detailOpen: boolean) => rendered.rerender(view(detailOpen)) };
}

function revealedCards() {
  return screen.getAllByRole("button");
}

beforeEach(() => {
  hoverZoomPreference.setEnabled(true);
  vi.spyOn(window, "matchMedia").mockImplementation((query) => ({
    matches: query === "(hover: hover) and (pointer: fine)",
    media: query,
    onchange: null,
    addEventListener: vi.fn<MediaQueryList["addEventListener"]>(),
    removeEventListener: vi.fn<MediaQueryList["removeEventListener"]>(),
    addListener: vi.fn<MediaQueryList["addListener"]>(),
    removeListener: vi.fn<MediaQueryList["removeListener"]>(),
    dispatchEvent: vi.fn<MediaQueryList["dispatchEvent"]>(),
  }));
});

afterEach(() => {
  cleanup();
  hoverZoomPreference.setEnabled(false);
  vi.restoreAllMocks();
});

describe("RevealShowcase", () => {
  it("opens the clicked card's details with its art", () => {
    const { onOpenCard } = renderRow();
    fireEvent.click(revealedCards()[0]!);
    expect(onOpenCard).toHaveBeenCalledWith("BT1-009", "BT1-009-P1");
  });

  it("lets keyboard users reach every revealed card", () => {
    renderRow();
    const cards = revealedCards();
    expect(cards).toHaveLength(2);
    for (const card of cards) expect(card.tagName).toBe("BUTTON");
  });

  it("shows the enlarged preview while the pointer is over a card", () => {
    renderRow();
    fireEvent.pointerEnter(revealedCards()[1]!, { pointerType: "mouse" });
    act(() => {
      window.dispatchEvent(Object.assign(new Event("pointermove"), { pointerType: "mouse", clientX: 40, clientY: 60 }));
    });
    expect(screen.getByTestId("card-zoom-preview")).toBeTruthy();
    fireEvent.pointerLeave(revealedCards()[1]!, { pointerType: "mouse" });
    expect(screen.queryByTestId("card-zoom-preview")).toBeNull();
  });

  it("holds the row while hovered and lets it go when the pointer leaves", () => {
    const { onHoldChange } = renderRow();
    fireEvent.pointerEnter(revealedCards()[0]!, { pointerType: "mouse" });
    expect(onHoldChange).toHaveBeenLastCalledWith(true);
    expect(screen.getByTestId("reveal-showcase").dataset.held).toBe("true");
    fireEvent.pointerLeave(revealedCards()[0]!, { pointerType: "mouse" });
    expect(onHoldChange).toHaveBeenLastCalledWith(false);
  });

  it("holds the row while a card detail opened from it stays open", () => {
    const { onHoldChange, rerender } = renderRow();
    fireEvent.pointerEnter(revealedCards()[0]!, { pointerType: "mouse" });
    fireEvent.click(revealedCards()[0]!);
    rerender(true);
    fireEvent.pointerLeave(revealedCards()[0]!, { pointerType: "mouse" });
    expect(onHoldChange).toHaveBeenLastCalledWith(true);
    rerender(false);
    expect(onHoldChange).toHaveBeenLastCalledWith(false);
  });

  it("takes pointer input only on its cards so the rest of the layer stays click-through", () => {
    const css = readStylesheet("game.css");
    expect(css).toMatch(/\.battle-showcase \{[^}]*pointer-events: none;/);
    expect(css).toMatch(/\.battle-showcase__card \{[^}]*pointer-events: auto;/);
  });
});
