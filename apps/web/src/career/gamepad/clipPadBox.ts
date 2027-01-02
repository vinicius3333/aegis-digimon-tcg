import { listPadScrollers } from "@/career/gamepad/listPadScrollers";
import { getInputTargetBox } from "@/game/input/getInputTargetBox";

export function clipPadBox(element: HTMLElement): DOMRect | undefined {
  let { left, top, right, bottom } = getInputTargetBox(element);
  for (const scroller of listPadScrollers(element)) {
    const frame = scroller.getBoundingClientRect();
    left = Math.max(left, frame.left);
    top = Math.max(top, frame.top);
    right = Math.min(right, frame.right);
    bottom = Math.min(bottom, frame.bottom);
  }
  return right > left && bottom > top ? new DOMRect(left, top, right - left, bottom - top) : undefined;
}
