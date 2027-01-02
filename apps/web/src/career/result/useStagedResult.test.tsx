import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PadPulse } from "@/career/gamepad/PadPulse";
import { vibrateCareerPad } from "@/career/gamepad/vibrateCareerPad";
import type { ResultCue } from "@/career/result/ResultCue";
import { useStagedResult } from "@/career/result/useStagedResult";
import { MotionMode } from "@/design/motion/MotionMode";
import { motionPreference } from "@/design/motion/motionPreference";
import { playSound } from "@/design/sound";

vi.mock("@/design/sound", () => ({ playSound: vi.fn<() => void>() }));
vi.mock("@/career/gamepad/vibrateCareerPad", () => ({ vibrateCareerPad: vi.fn<() => void>() }));

const cues: ResultCue[] = [
  { at: 80, kind: "win", pulse: PadPulse.VICTORY.value },
  { at: 620, kind: "memory", details: { steps: 6 } },
];

function Page() {
  return <output>{useStagedResult({ cues }) ? "settled" : "staging"}</output>;
}

const readStage = () => screen.getByRole("status").textContent;

beforeEach(() => {
  vi.useFakeTimers();
  vi.mocked(playSound).mockClear();
  vi.mocked(vibrateCareerPad).mockClear();
  motionPreference.setMode(MotionMode.FULL.value);
});

afterEach(() => {
  cleanup();
  motionPreference.setMode(MotionMode.SYSTEM.value);
  vi.useRealTimers();
});

it("plays each sound at its time, vibrates once for the win and then settles by itself", () => {
  render(<Page />);
  expect(readStage()).toBe("staging");
  act(() => vi.advanceTimersByTime(700));
  expect(vi.mocked(playSound).mock.calls).toEqual([
    ["win", undefined],
    ["memory", { steps: 6 }],
  ]);
  act(() => vi.advanceTimersByTime(3000));
  expect(readStage()).toBe("settled");
  expect(vibrateCareerPad).toHaveBeenCalledExactlyOnceWith(PadPulse.VICTORY.value);
});

it("settles at the first press and drops the sounds that did not play", () => {
  render(<Page />);
  act(() => vi.advanceTimersByTime(100));
  fireEvent.pointerDown(document.body);
  expect(readStage()).toBe("settled");
  act(() => vi.advanceTimersByTime(3000));
  expect(playSound).toHaveBeenCalledOnce();
});

it("shows everything at once with less motion", () => {
  motionPreference.setMode(MotionMode.REDUCED.value);
  render(<Page />);
  expect(readStage()).toBe("settled");
  expect(playSound).toHaveBeenCalledExactlyOnceWith("win", undefined);
});
