import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RoguelikeQueue } from "@/game/career/RoguelikeQueue";
import { I18nProvider } from "@/i18n/I18nProvider";

type RenderParams = { onPlayBot: (() => Promise<void>) | undefined };

function renderQueue({ onPlayBot }: RenderParams) {
  render(
    <I18nProvider>
      <RoguelikeQueue player={{ name: "Sora" }} perks={["fortress", "power"]} onPlayBot={onPlayBot} />
    </I18nProvider>,
  );
}

beforeEach(() => vi.useFakeTimers());

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("the wait for an Arena rival", () => {
  it("offers a bot after ten seconds and calls it once", () => {
    const onPlayBot = vi.fn<() => Promise<void>>(() => new Promise(() => {}));
    renderQueue({ onPlayBot });
    expect(screen.getByText("Fortress + Power")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
    act(() => vi.advanceTimersByTime(10_000));
    const button = screen.getByRole("button", { name: "Play a bot now" });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(onPlayBot).toHaveBeenCalledOnce();
  });

  it("offers no bot after the room is full", () => {
    renderQueue({ onPlayBot: undefined });
    act(() => vi.advanceTimersByTime(20_000));
    expect(screen.queryByRole("button")).toBeNull();
  });
});
