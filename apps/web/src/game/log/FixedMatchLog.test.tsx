import { cleanup, render, screen } from "@testing-library/react";
import { Phase } from "@aegis/shared/schema/enums";
import { afterEach, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n/I18nProvider";
import { FixedMatchLog } from "@/game/log/FixedMatchLog";

afterEach(cleanup);

it("lists every card of an answer with several cards", () => {
  render(
    <I18nProvider>
      <FixedMatchLog
        entries={[
          {
            id: "decision",
            turnCount: 1,
            turnSeat: 0,
            phase: Phase.Main,
            kind: "you",
            text: "Ana · Choose 2 cards → Chose:",
            list: { ordered: false, items: [{ text: "Gammamon" }, { text: "Agumon" }] },
          },
        ]}
        playerNames={{ 0: "Ana", 1: "Bia" }}
        onExpand={vi.fn<() => void>()}
      />
    </I18nProvider>,
  );

  expect(screen.getByText("Gammamon")).toBeTruthy();
  expect(screen.getByText("Agumon")).toBeTruthy();
});
