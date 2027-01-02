import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { CareerWaitingScene } from "@/game/career/CareerWaitingScene";

afterEach(cleanup);

it("sets the desktop scale only while the waiting scene is open", () => {
  render(<CareerWaitingScene match={{ deckId: "deck", isFriendGame: true }} />);
  const { style } = document.documentElement;
  expect(Number(style.getPropertyValue("--hud-scale"))).toBeGreaterThanOrEqual(1);
  cleanup();
  expect(style.getPropertyValue("--hud-scale")).toBe("");
});
