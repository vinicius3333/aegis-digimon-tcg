import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { getPadShownBox } from "@/career/gamepad/getPadShownBox";
import { motionPreference } from "@/design/motion/motionPreference";

const GLIDE_MS = 45;
const LARGEST_SHARE = 0.7;
const corners = ["top-left", "top-right", "bottom-left", "bottom-right"] as const;

type Box = { left: number; top: number; width: number; height: number };

type Props = { getTarget: () => HTMLElement | undefined };

function mapBox(getValue: (side: keyof Box) => number): Box {
  return { left: getValue("left"), top: getValue("top"), width: getValue("width"), height: getValue("height") };
}

export function CareerPadCursor({ getTarget }: Props) {
  const cursor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = cursor.current;
    let frame = 0;
    let lastTime = performance.now();
    let target: HTMLElement | undefined;
    let shown: Box | undefined;
    let lag: Box = mapBox(() => 0);

    function hide() {
      shown = undefined;
      if (element) {
        element.hidden = true;
      }
    }

    function follow(now: number) {
      frame = requestAnimationFrame(follow);
      const next = getTarget();
      const box = next ? getPadShownBox(next) : undefined;
      const isScreen = box && box.width * box.height > window.innerWidth * window.innerHeight * LARGEST_SHARE;
      if (!element || !box || isScreen) {
        hide();
        target = next;
        return;
      }
      if (next !== target) {
        const from = shown;
        lag = mapBox((side) => (from && !motionPreference.isReduced() ? from[side] - box[side] : 0));
        target = next;
      }
      const rest = Math.exp(-(now - lastTime) / GLIDE_MS);
      lag = mapBox((side) => (Math.abs(lag[side] * rest) < 0.5 ? 0 : lag[side] * rest));
      lastTime = now;
      shown = mapBox((side) => box[side] + lag[side]);
      element.hidden = false;
      element.style.transform = `translate(${shown.left}px, ${shown.top}px)`;
      element.style.width = `${shown.width}px`;
      element.style.height = `${shown.height}px`;
    }

    frame = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(frame);
  }, [getTarget]);

  return createPortal(
    <div ref={cursor} className="career-pad-cursor" aria-hidden="true" hidden>
      {corners.map((corner) => (
        <i key={corner} data-corner={corner} />
      ))}
    </div>,
    document.body,
  );
}
