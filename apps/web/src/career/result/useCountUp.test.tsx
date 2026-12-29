import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useCountUp } from "@/career/result/useCountUp";

type Props = { target: number; name?: string };

function Amount(props: Props) {
  return <output>{useCountUp(props)}</output>;
}

function readAmount() {
  return Number(screen.getByRole("status").textContent);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("rolls a reward up from zero to the exact amount", () => {
  render(<Amount target={300} />);
  expect(readAmount()).toBe(0);
  act(() => vi.advanceTimersByTime(300));
  expect(readAmount()).toBeGreaterThan(0);
  expect(readAmount()).toBeLessThan(300);
  act(() => vi.advanceTimersByTime(1000));
  expect(readAmount()).toBe(300);
});

it("remembers a named amount and rolls from it after the screen opens again", () => {
  const first = render(<Amount name="test-bits" target={500} />);
  expect(readAmount()).toBe(500);
  first.unmount();
  render(<Amount name="test-bits" target={200} />);
  expect(readAmount()).toBe(500);
  act(() => vi.advanceTimersByTime(300));
  expect(readAmount()).toBeLessThan(500);
  act(() => vi.advanceTimersByTime(1000));
  expect(readAmount()).toBe(200);
});
