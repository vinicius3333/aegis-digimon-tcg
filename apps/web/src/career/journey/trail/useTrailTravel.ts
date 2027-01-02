import { useCallback, useEffect, useMemo, useRef, type MouseEvent, type PointerEvent, type RefObject } from "react";
import type { TrailMotion } from "@/career/journey/trail/TrailMotion";

const WHEEL_STOPS_PER_PIXEL = 0.004;
const WHEEL_LINE_PIXELS = 16;
const DRAG_PIXELS_PER_STOP = 96;
const DRAG_THRESHOLD = 6;
const SNAP_DELAY_MILLISECONDS = 170;

type Params = {
  stage: RefObject<HTMLElement | null>;
  motion: TrailMotion;
  lastIndex: number;
  onFocusChange: (index: number) => void;
};

type Drag = { pointerId: number; startY: number; startTarget: number; hasMoved: boolean };

type Handlers = {
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  onPointerUp: (event: PointerEvent<HTMLElement>) => void;
  onPointerCancel: (event: PointerEvent<HTMLElement>) => void;
  onClickCapture: (event: MouseEvent<HTMLElement>) => void;
};

type Travel = { handlers: Handlers; travelTo: (index: number) => void };

export function useTrailTravel({ stage, motion, lastIndex, onFocusChange }: Params): Travel {
  const drag = useRef<Drag | undefined>(undefined);
  const focused = useRef(Math.round(motion.target));
  const snapTimer = useRef<number | undefined>(undefined);
  const shouldSkipClick = useRef(false);

  const travelTo = useCallback(
    (value: number) => {
      motion.target = Math.min(lastIndex, Math.max(0, value));
      motion.touchedAt = performance.now();
      motion.wake();
      const nearest = Math.round(motion.target);
      if (nearest !== focused.current) {
        focused.current = nearest;
        onFocusChange(nearest);
      }
    },
    [motion, lastIndex, onFocusChange],
  );

  const settle = useCallback(() => travelTo(Math.round(motion.target)), [motion, travelTo]);

  useEffect(() => {
    const element = stage.current;
    if (!element) {
      return undefined;
    }
    function handleWheel(event: WheelEvent) {
      const pixels = event.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? event.deltaY : event.deltaY * WHEEL_LINE_PIXELS;
      const next = motion.target - pixels * WHEEL_STOPS_PER_PIXEL;
      if ((next < 0 && motion.target <= 0) || (next > lastIndex && motion.target >= lastIndex)) {
        return;
      }
      event.preventDefault();
      travelTo(next);
      window.clearTimeout(snapTimer.current);
      snapTimer.current = window.setTimeout(settle, SNAP_DELAY_MILLISECONDS);
    }
    element.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      element.removeEventListener("wheel", handleWheel);
      window.clearTimeout(snapTimer.current);
    };
  }, [stage, motion, lastIndex, travelTo, settle]);

  const handlers = useMemo<Handlers>(() => {
    function endDrag(event: PointerEvent<HTMLElement>) {
      const active = drag.current;
      if (active?.pointerId !== event.pointerId) {
        return;
      }
      drag.current = undefined;
      if (active.hasMoved) {
        shouldSkipClick.current = true;
        window.setTimeout(() => {
          shouldSkipClick.current = false;
        }, 0);
        settle();
      }
    }
    return {
      onPointerDown(event) {
        if (event.button === 0) {
          drag.current = {
            pointerId: event.pointerId,
            startY: event.clientY,
            startTarget: motion.target,
            hasMoved: false,
          };
        }
      },
      onPointerMove(event) {
        const active = drag.current;
        if (active?.pointerId !== event.pointerId) {
          return;
        }
        const offset = event.clientY - active.startY;
        if (!active.hasMoved && Math.abs(offset) > DRAG_THRESHOLD) {
          active.hasMoved = true;
          event.currentTarget.setPointerCapture(event.pointerId);
        }
        if (active.hasMoved) {
          travelTo(active.startTarget + offset / DRAG_PIXELS_PER_STOP);
        }
      },
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
      onClickCapture(event) {
        if (shouldSkipClick.current) {
          shouldSkipClick.current = false;
          event.preventDefault();
          event.stopPropagation();
        }
      },
    };
  }, [motion, travelTo, settle]);

  return { handlers, travelTo };
}
