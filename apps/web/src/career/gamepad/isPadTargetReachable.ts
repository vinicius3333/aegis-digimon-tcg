import { listPadScrollers } from "@/career/gamepad/listPadScrollers";
import { getInputTargetBox } from "@/game/input/getInputTargetBox";

type Params = { target: HTMLElement; current: HTMLElement };

export function isPadTargetReachable({ target, current }: Params): boolean {
  const { left, top, right, bottom } = getInputTargetBox(target);
  return listPadScrollers(target)
    .filter((scroller) => !scroller.contains(current))
    .every((scroller) => {
      const frame = scroller.getBoundingClientRect();
      return left < frame.right && right > frame.left && top < frame.bottom && bottom > frame.top;
    });
}
