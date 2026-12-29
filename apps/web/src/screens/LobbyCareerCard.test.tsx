import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { DECKS } from "@/game/decks";
import { I18nProvider } from "@/i18n/I18nProvider";
import { Lobby } from "@/screens/Lobby";
import type { Screen } from "@/design/primitives";

afterEach(cleanup);

it("opens Career Mode from the Play screen without changing the chosen mode", () => {
  const onNav = vi.fn<(screen: Screen) => void>();
  render(
    <I18nProvider>
      <Lobby
        player={{ name: "Tamer", color: "Blue", shards: 0 }}
        decks={DECKS}
        activeDeckId={DECKS[0]!.id}
        onSelectDeck={() => undefined}
        onCopyDeck={() => undefined}
        onNav={onNav}
        onStart={() => undefined}
      />
    </I18nProvider>,
  );
  const card = screen.getByRole("button", { name: /Career Mode/ });
  fireEvent.click(card);
  expect(onNav).toHaveBeenCalledWith("career");
  expect(card.hasAttribute("aria-pressed")).toBe(false);
  expect(screen.getByRole("button", { name: /Quick Match/ }).getAttribute("aria-pressed")).toBe("true");
});
