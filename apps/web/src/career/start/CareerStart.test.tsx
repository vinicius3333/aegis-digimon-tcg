import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { CareerStart } from "@/career/start/CareerStart";
import { careerStarterKeyCards } from "@/career/start/careerStarterKeyCards";
import { I18nProvider } from "@/i18n/I18nProvider";

function renderStart() {
  const onStart = vi.fn<(starter: CareerStarter) => void>();
  render(
    <I18nProvider>
      <CareerStart busy={false} onStart={onStart} />
    </I18nProvider>,
  );
  return { onStart };
}

function swipe(distance: number) {
  const stage = document.querySelector(".career-starters__stage")!;
  fireEvent.pointerDown(stage, { clientX: 200 });
  fireEvent.pointerUp(stage, { clientX: 200 + distance });
}

const isChosen = (name: string) => screen.getByRole<HTMLInputElement>("radio", { name }).checked;

afterEach(cleanup);

it("confirms the starter in focus", () => {
  const { onStart } = renderStart();
  expect(screen.getByRole("group", { name: "Choose your starter" })).toBeTruthy();
  fireEvent.click(screen.getByRole("radio", { name: "Patamon" }));
  expect(screen.getByRole("heading", { name: /Patamon/ })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /^Pick Patamon/ }));
  expect(onStart).toHaveBeenCalledExactlyOnceWith(CareerStarter.PATAMON.value);
});

it("opens the real deck list with its play style, every card and its count", () => {
  const { onStart } = renderStart();
  fireEvent.click(screen.getByRole("radio", { name: "Gabumon" }));
  fireEvent.click(screen.getByRole("button", { name: "Deck list" }));
  const deck = within(screen.getByRole("dialog", { name: "Cocytus Blue" }));
  expect(deck.getByText("Strips sources to weaken rival Digimon.")).toBeTruthy();
  const { eggs, main } = CareerStarter.GABUMON;
  const cards = document.querySelectorAll(".deck-grid-card__open, .deck-list-row__open");
  expect(cards).toHaveLength([...eggs, ...main].length);
  fireEvent.click(deck.getByRole("button", { name: /^Pick Gabumon/ }));
  expect(onStart).toHaveBeenCalledExactlyOnceWith(CareerStarter.GABUMON.value);
  fireEvent.click(deck.getByRole("button", { name: "Close" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it.each(Object.values(CareerStarter))("shows key cards that are in the $digimon deck", ({ value, eggs, main }) => {
  const cardIds = [...eggs, ...main].map(([cardId]) => cardId as string);
  expect(careerStarterKeyCards[value].filter((cardId) => !cardIds.includes(cardId))).toEqual([]);
});

it("moves with the arrows on screen and wraps around", () => {
  renderStart();
  fireEvent.click(screen.getByRole("button", { name: "Patamon" }));
  expect(isChosen("Patamon")).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Agumon" }));
  expect(isChosen("Agumon")).toBe(true);
});

it("moves with a swipe and ignores a tap", () => {
  renderStart();
  swipe(-80);
  expect(isChosen("Gabumon")).toBe(true);
  swipe(80);
  expect(isChosen("Agumon")).toBe(true);
  swipe(10);
  expect(isChosen("Agumon")).toBe(true);
});
