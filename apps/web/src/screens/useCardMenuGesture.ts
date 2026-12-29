import { useEffect, useRef, type DOMAttributes, type PointerEvent } from "react";
import { pressGesture, swallowNextClick } from "@/game/pressGesture";

const HOLD_MS = 500;

type Params = { onMenu: (() => void) | undefined };

type Press = { x: number; y: number; timer: number };

export function useCardMenuGesture({ onMenu }: Params): DOMAttributes<HTMLElement> {
  const press = useRef<Press>(undefined);
  const isTouching = useRef(false);

  function cancel() {
    window.clearTimeout(press.current?.timer);
    press.current = undefined;
  }

  function release() {
    cancel();
    isTouching.current = false;
  }

  useEffect(() => cancel, []);

  if (!onMenu) {
    return {};
  }

  function openFromHold() {
    cancel();
    swallowClickOnRelease();
    onMenu?.();
  }

  return {
    onPointerDown: ({ pointerType, clientX: x, clientY: y }: PointerEvent) => {
      release();
      if (pointerType !== "mouse") {
        isTouching.current = true;
        press.current = { x, y, timer: window.setTimeout(openFromHold, HOLD_MS) };
      }
    },
    onPointerMove: ({ clientX, clientY }: PointerEvent) => {
      const start = press.current;
      if (start && pressGesture({ dx: clientX - start.x, dy: clientY - start.y, touch: true }) !== "press") {
        cancel();
      }
    },
    onPointerUp: release,
    onPointerCancel: release,
    onContextMenu: (event) => {
      event.preventDefault();
      if (press.current) {
        openFromHold();
      } else if (!isTouching.current) {
        onMenu();
      }
    },
  };
}

function swallowClickOnRelease() {
  const release = new AbortController();
  const options = { capture: true, signal: release.signal };
  window.addEventListener(
    "pointerup",
    () => {
      release.abort();
      swallowNextClick();
    },
    options,
  );
  window.addEventListener("pointercancel", () => release.abort(), options);
}
