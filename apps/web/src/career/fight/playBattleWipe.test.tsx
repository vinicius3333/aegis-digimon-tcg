import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { playBattleWipe } from "@/career/fight/playBattleWipe";
import { MotionMode } from "@/design/motion/MotionMode";
import { motionPreference } from "@/design/motion/motionPreference";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  motionPreference.setMode(MotionMode.SYSTEM.value);
  vi.useRealTimers();
});

it("covers the page for less than a second and then leaves", () => {
  motionPreference.setMode(MotionMode.FULL.value);
  playBattleWipe({ rivalName: "Agumon", rivalColor: "#d22" });
  expect(document.querySelector(".career-battle-wipe")).not.toBeNull();
  vi.advanceTimersByTime(1000);
  expect(document.querySelector(".career-battle-wipe")).toBeNull();
});

it("shows nothing to a player who asked for less motion", () => {
  motionPreference.setMode(MotionMode.REDUCED.value);
  playBattleWipe({ rivalName: "Agumon", rivalColor: "#d22" });
  expect(document.querySelector(".career-battle-wipe")).toBeNull();
});
