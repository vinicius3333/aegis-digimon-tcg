import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CareerCommand } from "@/career/shell/CareerCommand";
import { CareerTalk } from "@/career/talk/CareerTalk";
import { motionPreference } from "@/design/motion/motionPreference";
import { I18nProvider } from "@/i18n/I18nProvider";

const line = "Welcome to the shop.";

function renderTalk() {
  render(
    <I18nProvider>
      <CareerTalk name="Jijimon" line={line}>
        <CareerCommand onClick={() => {}}>First</CareerCommand>
        <CareerCommand onClick={() => {}}>Second</CareerCommand>
      </CareerTalk>
    </I18nProvider>,
  );
}

function readTypedText() {
  const text = document.querySelector(".career-talk__line")?.textContent ?? "";
  const waiting = document.querySelector(".career-talk__line > span")?.textContent ?? "";
  return text.slice(0, text.length - waiting.length);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(motionPreference, "useReduced").mockReturnValue(false);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("the dialogue window", () => {
  it("types the line, and gives screen readers the whole line at once", () => {
    renderTalk();
    expect(document.querySelector("[aria-live]")?.textContent).toBe(line);
    expect(readTypedText()).not.toBe(line);
    for (let count = 0; count < line.length; count += 1) {
      act(() => vi.advanceTimersByTime(50));
    }
    expect(readTypedText()).toBe(line);
  });

  it("finishes the line on a click", () => {
    renderTalk();
    fireEvent.click(screen.getByRole("region", { name: "Jijimon" }));
    expect(readTypedText()).toBe(line);
  });

  it("does not type under reduced motion", () => {
    vi.spyOn(motionPreference, "useReduced").mockReturnValue(true);
    renderTalk();
    expect(readTypedText()).toBe(line);
  });

  it("moves between commands with the arrow keys and wraps around", () => {
    renderTalk();
    const [first, second] = [
      screen.getByRole("button", { name: "First" }),
      screen.getByRole("button", { name: "Second" }),
    ];
    first.focus();
    fireEvent.keyDown(first, { key: "ArrowDown" });
    expect(document.activeElement).toBe(second);
    fireEvent.keyDown(second, { key: "ArrowDown" });
    expect(document.activeElement).toBe(first);
    fireEvent.keyDown(first, { key: "End" });
    expect(document.activeElement).toBe(second);
  });
});
