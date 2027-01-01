// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { App } from "@/App";
import { accountApi } from "@/account/client";

vi.mock("@/game/useFamousDecks", () => ({ useFamousDecks: () => ({ decks: [] }) }));
vi.mock("@/design/PixelBackdrop", () => ({ PixelBackdrop: () => null }));

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});

it.each([
  { answer: "nothing", load: () => Promise.reject(new TypeError("Failed to fetch")), expected: "Retry" },
  { answer: "no account", load: () => Promise.resolve(null), expected: "Sign in" },
])(
  "shows $expected on a Career page when the server answers $answer",
  async ({ load, expected }) => {
    vi.stubGlobal(
      "fetch",
      vi.fn<() => Promise<Response>>(async () => new Response("null", { status: 503 })),
    );
    vi.spyOn(accountApi, "me").mockImplementation(load);
    window.history.replaceState(null, "", "/career/shop");
    render(<App />);
    const page = (await screen.findByRole("main", {}, { timeout: 10_000 })).closest("main")!;
    expect(Array.from(page.querySelectorAll("button"), (button) => button.textContent)).toEqual([expected]);
  },
  15_000,
);
