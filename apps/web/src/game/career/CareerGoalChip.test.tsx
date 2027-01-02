import { CareerGoalKind } from "@aegis/shared/career/CareerGoalKind";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CareerGoalChip } from "@/game/career/CareerGoalChip";
import { I18nProvider } from "@/i18n/I18nProvider";

const security = { kind: CareerGoalKind.KEEP_SECURITY.value, amount: 2 };
const optionCardId = "BT1-090";
const turns = { kind: CareerGoalKind.WIN_BY_TURN.value, amount: 14 };

type ChipProps = Partial<Parameters<typeof CareerGoalChip>[0]>;

function getChip(props: ChipProps = {}) {
  return (
    <I18nProvider>
      <CareerGoalChip goal={security} mainDeck={[]} turnCount={3} securityCount={5} {...props} />
    </I18nProvider>
  );
}

function getState() {
  return document.querySelector(".career-goal")?.getAttribute("data-state");
}

beforeEach(() => vi.useFakeTimers());

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("the bonus goal chip", () => {
  it("shows the goal and its progress, and opens the full text on a press", () => {
    render(getChip({ goal: turns, turnCount: 5 }));
    const chip = screen.getByRole("button", { name: /Win by turn 14\. Turn 5 of 14/ });
    expect(chip.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(chip);
    expect(document.querySelector(".career-goal__card")?.textContent).toContain("On track");
    fireEvent.keyDown(chip, { key: "Escape" });
    expect(document.querySelector(".career-goal__card")).toBeNull();
  });

  it("tells the player once when the goal is lost, then closes the notice", () => {
    const { rerender } = render(getChip({ securityCount: 2 }));
    expect(getState()).toBe("at-risk");
    expect(screen.getByRole("status").textContent).toBe("");
    rerender(getChip({ securityCount: 1 }));
    expect(getState()).toBe("lost");
    expect(screen.getByRole("status").textContent).toContain("Recover security");
    act(() => vi.advanceTimersByTime(5000));
    expect(document.querySelector(".career-goal__card")).toBeNull();
    rerender(getChip({ securityCount: 3 }));
    expect(getState()).toBe("on-track");
    rerender(getChip({ securityCount: 1 }));
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("waits for the rival's greeting when the deck breaks the goal from the start", () => {
    render(getChip({ goal: { kind: CareerGoalKind.NO_OPTIONS.value }, mainDeck: [optionCardId], turnCount: 1 }));
    expect(getState()).toBe("lost");
    expect(document.querySelector(".career-goal__card")).toBeNull();
    act(() => vi.advanceTimersByTime(5000));
    expect(document.querySelector(".career-goal__card")?.textContent).toContain("Change your deck");
    act(() => vi.advanceTimersByTime(5000));
    expect(document.querySelector(".career-goal__card")).toBeNull();
  });

  it("does not repeat the notice after a reconnect", () => {
    render(getChip({ goal: turns, turnCount: 17 }));
    expect(getState()).toBe("lost");
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("follows the settled result once the battle ends", () => {
    const { rerender } = render(getChip({ isMet: true }));
    expect(document.querySelector(".career-goal")?.hasAttribute("data-met")).toBe(true);
    rerender(getChip({ isMet: false }));
    expect(getState()).toBe("lost");
    expect(screen.getByRole("status").textContent).toBe("");
  });
});
