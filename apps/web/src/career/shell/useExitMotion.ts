import { useLayoutEffect, type RefObject } from "react";
import { toLocalPixels } from "@/career/shell/toLocalPixels";
import { motionPreference } from "@/design/motion/motionPreference";

const EXIT_MS = 120;
const DROP_PIXELS = 12;

type Params = { mark: RefObject<HTMLElement | null>; layer: string; floatsIn?: string };

export function useExitMotion({ mark, layer, floatsIn }: Params): void {
  useLayoutEffect(() => {
    const element = mark.current?.closest<HTMLElement>(layer);
    const host = element?.parentElement;
    if (!element || !host) {
      return undefined;
    }
    return () => {
      const box = element.getBoundingClientRect();
      const scrolled = [...element.querySelectorAll("*")].flatMap((part) =>
        part.scrollTop > 0 ? [{ part, top: part.scrollTop }] : [],
      );
      queueMicrotask(() => {
        const isReplaced = [...host.children].some((child) => child.matches(layer));
        if (element.isConnected || !host.isConnected || isReplaced || motionPreference.isReduced()) {
          return;
        }
        const stage = floatsIn ? document.querySelector(floatsIn) : null;
        if (stage) {
          const toLocal = (pixels: number) => `${toLocalPixels({ host: stage, pixels })}px`;
          Object.assign(element.style, {
            position: "absolute",
            left: toLocal(box.left),
            top: toLocal(box.top),
            width: toLocal(box.width),
            height: toLocal(box.height),
          });
        }
        playExit({ element, host: stage ?? host });
        for (const { part, top } of scrolled) {
          part.scrollTop = top;
        }
      });
    };
  }, [mark, layer, floatsIn]);
}

type ExitParams = { element: HTMLElement; host: Element };

function playExit({ element, host }: ExitParams): void {
  if (!element.animate) {
    return;
  }
  element.inert = true;
  element.dataset.exit = "";
  host.append(element);
  const panel = element.querySelector(".career-dialog") ?? element;
  panel.animate([{ transform: "none" }, { transform: `translateY(${DROP_PIXELS}px)` }], EXIT_MS);
  element.animate([{ opacity: 1 }, { opacity: 0 }], EXIT_MS).onfinish = () => element.remove();
}
