import { clipPadBox } from "@/career/gamepad/clipPadBox";
import { getInputTargetBox } from "@/game/input/getInputTargetBox";

const SHOWN_SHARE = 1 / 3;

export function getPadShownBox(element: HTMLElement): DOMRect | undefined {
  const box = getInputTargetBox(element);
  const clipped = clipPadBox(element);
  const isShown = clipped && clipped.width > box.width * SHOWN_SHARE && clipped.height > box.height * SHOWN_SHARE;
  return isShown ? box : undefined;
}
