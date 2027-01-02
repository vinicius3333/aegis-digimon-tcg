import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { careerPadDevice } from "@/career/gamepad/careerPadDevice";
import { padVibrationPreference } from "@/career/gamepad/padVibrationPreference";
import { PadPulse } from "@/career/gamepad/PadPulse";
import { vibrateCareerPad } from "@/career/gamepad/vibrateCareerPad";
import { motionPreference } from "@/design/motion/motionPreference";
import { ArenaInputDevice } from "@/game/input/ArenaInputDevice";

const playEffect = vi.fn<GamepadHapticActuator["playEffect"]>(() => Promise.resolve("complete"));

beforeEach(() => {
  playEffect.mockClear();
  const pads = [null, { connected: true, timestamp: 1, vibrationActuator: { playEffect } }];
  Object.defineProperty(navigator, "getGamepads", { configurable: true, value: () => pads });
  careerPadDevice.set({ device: ArenaInputDevice.GAMEPAD.value });
});

afterEach(() => {
  vi.restoreAllMocks();
  careerPadDevice.set({ device: undefined });
  Reflect.deleteProperty(navigator, "getGamepads");
});

it("vibrates the controller in use", () => {
  vibrateCareerPad(PadPulse.VICTORY.value);
  expect(playEffect).toHaveBeenCalledWith("dual-rumble", expect.objectContaining({ duration: 420 }));
});

it("stays still for keyboard, reduced motion or a player who turned it off", () => {
  careerPadDevice.set({ device: ArenaInputDevice.KEYBOARD.value });
  vibrateCareerPad(PadPulse.CONFIRM.value);
  careerPadDevice.set({ device: ArenaInputDevice.GAMEPAD.value });
  vi.spyOn(motionPreference, "isReduced").mockReturnValueOnce(true);
  vibrateCareerPad(PadPulse.CONFIRM.value);
  padVibrationPreference.toggle();
  vibrateCareerPad(PadPulse.CONFIRM.value);
  padVibrationPreference.toggle();
  expect(playEffect).not.toHaveBeenCalled();
});
