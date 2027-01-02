import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ArenaInputCommand } from "@/game/input/ArenaInputCommand";
import { startInputLoop } from "@/game/input/startInputLoop";

let pressed: number[] = [];

beforeEach(() => {
  pressed = [];
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  Object.defineProperty(navigator, "getGamepads", {
    configurable: true,
    value: () => [
      {
        index: 0,
        id: "Xbox",
        connected: true,
        mapping: "standard",
        axes: [0, 0, 0, 0],
        buttons: Array.from({ length: 17 }, (_, index) => ({ pressed: pressed.includes(index) })),
      },
    ],
  });
});

afterEach(() => {
  vi.useRealTimers();
  Reflect.deleteProperty(navigator, "getGamepads");
});

function start() {
  const onCommand = vi.fn<(command: ArenaInputCommand) => void>();
  const loop = startInputLoop({ attributes: ["disabled"], onCommand, onChange: () => undefined });
  return { ...loop, onCommand };
}

function hold(buttons: number[]) {
  pressed = buttons;
  vi.advanceTimersToNextFrame();
}

it("does not carry a held button from one screen into the next", () => {
  const career = start();
  hold([]);
  hold([0]);
  expect(career.onCommand).toHaveBeenCalledOnce();
  career.stop();
  const battle = start();
  hold([0]);
  hold([0]);
  expect(battle.onCommand).not.toHaveBeenCalled();
  hold([]);
  hold([0]);
  expect(battle.onCommand).toHaveBeenCalledOnce();
  battle.stop();
});

it("lets only the newest screen act while two are mounted", () => {
  const career = start();
  const battle = start();
  hold([]);
  hold([0]);
  expect(battle.onCommand).toHaveBeenCalledOnce();
  expect(career.onCommand).not.toHaveBeenCalled();
  battle.stop();
  hold([0]);
  expect(career.onCommand).not.toHaveBeenCalled();
  hold([]);
  hold([0]);
  expect(career.onCommand).toHaveBeenCalledOnce();
  career.stop();
});
