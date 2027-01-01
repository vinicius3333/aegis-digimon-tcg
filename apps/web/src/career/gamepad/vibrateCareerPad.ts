import { careerPadDevice } from "@/career/gamepad/careerPadDevice";
import { PadPulse } from "@/career/gamepad/PadPulse";
import { padVibrationPreference } from "@/career/gamepad/padVibrationPreference";
import { motionPreference } from "@/design/motion/motionPreference";
import { ArenaInputDevice } from "@/game/input/ArenaInputDevice";

export function vibrateCareerPad(kind: PadPulse): void {
  const isUsingPad = careerPadDevice.get().device === ArenaInputDevice.GAMEPAD.value;
  if (!isUsingPad || !padVibrationPreference.isEnabled() || motionPreference.isReduced()) {
    return;
  }
  const { duration, weakMagnitude, strongMagnitude } = Object.values(PadPulse).find(({ value }) => value === kind)!;
  const pads = navigator.getGamepads?.() ?? [];
  const pad = pads
    .filter((entry) => entry?.connected && entry.vibrationActuator)
    .sort((first, second) => second!.timestamp - first!.timestamp)[0];
  pad?.vibrationActuator
    ?.playEffect?.("dual-rumble", { duration, weakMagnitude, strongMagnitude })
    .catch(() => undefined);
}
