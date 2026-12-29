import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { createBlankDeck, type DeckListing } from "@/game/decks";
import { I18nProvider } from "@/i18n/I18nProvider";
import { DeckEditor } from "@/screens/DeckEditor";

const deck: DeckListing = {
  ...createBlankDeck([], "Red", "Rival deck"),
  mainDeck: ["BT1-009", "BT1-009", "BT1-009", "BT1-084", "BT1-085", "BT1-085"],
  eggDeck: ["BT1-001", "BT1-001"],
};

function renderDeck(isReadOnly: boolean) {
  const onSave = vi.fn<(deck: DeckListing, active: boolean) => void>();
  const view = render(
    <I18nProvider>
      <DeckEditor
        deck={deck}
        isReadOnly={isReadOnly}
        onSave={onSave}
        onClose={() => undefined}
        onNav={() => undefined}
      />
    </I18nProvider>,
  );
  return { onSave, ...view };
}

const editControls = /^(Add|Remove|Save|Delete|Import|Export|Play|Auto)/;

afterEach(cleanup);

it("shows every card of the deck without a pool or an edit control", () => {
  const { container } = renderDeck(true);
  expect(container.querySelectorAll("[data-pool-card]")).toHaveLength(0);
  expect(screen.queryAllByRole("button", { name: editControls })).toHaveLength(0);
  expect(screen.queryByRole("searchbox")).toBeNull();
  expect(container.querySelectorAll(".deck-grid-card__open, .deck-list-row__open")).toHaveLength(4);
});

it("keeps the editor as it was without the read-only mode", () => {
  const { container } = renderDeck(false);
  expect(container.querySelectorAll("[data-pool-card]").length).toBeGreaterThan(0);
  expect(screen.getAllByRole("button", { name: /^Remove / }).length).toBeGreaterThan(0);
  expect(container.querySelector("[data-read-only]")).toBeNull();
});

it("opens a card to read, and never saves the deck", () => {
  const { container, onSave, unmount } = renderDeck(true);
  fireEvent.click(container.querySelector(".deck-grid-card__open, .deck-list-row__open")!);
  const card = within(screen.getByRole("dialog"));
  expect(card.queryAllByRole("button", { name: editControls })).toHaveLength(0);
  unmount();
  expect(onSave).not.toHaveBeenCalled();
});
