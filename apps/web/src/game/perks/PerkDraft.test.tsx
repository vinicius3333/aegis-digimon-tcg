import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PerkDraft } from "@/game/perks/PerkDraft";
import { I18nProvider } from "@/i18n/I18nProvider";

const perks = ["recovery", "de-digivolve", "all-out"] as const;

type DraftProps = Pick<ComponentProps<typeof PerkDraft>, "reason" | "secondsToChoose">;

function renderDraft({ reason, secondsToChoose }: DraftProps = { reason: "comeback", secondsToChoose: 20 }) {
  const onChoose = vi.fn<(optionIndex: number) => void>();
  render(
    <I18nProvider>
      <PerkDraft reason={reason} perks={perks} secondsToChoose={secondsToChoose} onChoose={onChoose} />
    </I18nProvider>,
  );
  return onChoose;
}

function pass(ms: number) {
  act(() => vi.advanceTimersByTime(ms));
}

beforeEach(() => vi.useFakeTimers());

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("the perk choice during a battle", () => {
  it("ignores a click left over from the board, then sends one choice only", () => {
    const onChoose = renderDraft();
    const [, second, third] = screen.getAllByRole("button");
    fireEvent.click(second!);
    expect(onChoose).not.toHaveBeenCalled();
    pass(500);
    fireEvent.click(second!);
    fireEvent.click(third!);
    expect(onChoose).toHaveBeenCalledExactlyOnceWith(1);
  });

  it("lets the player look at the board while the time keeps running", () => {
    renderDraft();
    pass(5000);
    fireEvent.click(screen.getByRole("button", { name: "View board" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    pass(3000);
    const back = screen.getByRole("button", { name: "Choose your perk" });
    expect(back.textContent).toContain("12");
    fireEvent.click(back);
    const dialog = within(screen.getByRole("dialog", { name: "Time to turn it around!" }));
    expect(dialog.getByText("12")).toBeTruthy();
    expect(dialog.getAllByRole("button")).toHaveLength(perks.length + 1);
  });

  it("gives the player all the time they want before a Journey fight", () => {
    renderDraft({ reason: "opening" });
    const dialog = within(screen.getByRole("dialog", { name: "Start with a perk!" }));
    expect(dialog.queryByText(/seconds to choose/)).toBeNull();
    pass(60_000);
    fireEvent.click(dialog.getByRole("button", { name: "View board" }));
    expect(screen.getByRole("button", { name: "Choose your perk" }).textContent).toBe("Choose your perk");
  });
});
