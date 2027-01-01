import { listPadScrollers } from "@/career/gamepad/listPadScrollers";
import { toLocalPixels } from "@/career/shell/toLocalPixels";
import { motionPreference } from "@/design/motion/motionPreference";
import { getInputTargetBox } from "@/game/input/getInputTargetBox";

const MARGIN = 28;

type OverflowParams = { start: number; end: number; frameStart: number; frameEnd: number };

function getOverflow({ start, end, frameStart, frameEnd }: OverflowParams): number {
  if (end - start > frameEnd - frameStart - MARGIN * 2) {
    return start - frameStart - MARGIN;
  }
  if (start < frameStart + MARGIN) {
    return start - frameStart - MARGIN;
  }
  return Math.max(0, end - frameEnd + MARGIN);
}

export function revealPadTarget(element: HTMLElement): void {
  const box = getInputTargetBox(element);
  for (const scroller of listPadScrollers(element)) {
    const frame = scroller.getBoundingClientRect();
    const top = getOverflow({ start: box.top, end: box.bottom, frameStart: frame.top, frameEnd: frame.bottom });
    const left = getOverflow({ start: box.left, end: box.right, frameStart: frame.left, frameEnd: frame.right });
    if (top !== 0 || left !== 0) {
      scroller.scrollBy?.({
        top: toLocalPixels({ host: scroller, pixels: top }),
        left: toLocalPixels({ host: scroller, pixels: left }),
        behavior: motionPreference.isReduced() ? "instant" : "smooth",
      });
    }
  }
}
