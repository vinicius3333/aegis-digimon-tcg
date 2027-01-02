import { useLayoutEffect, useState, type RefObject } from "react";
import type { SoloStageArea } from "@/packOpening/scene/SoloStageArea";

type Params = { root: RefObject<HTMLElement | null>; spot: RefObject<HTMLElement | null> };

export function useSoloStageArea({ root, spot }: Params): SoloStageArea | undefined {
  const [area, setArea] = useState<SoloStageArea>();

  useLayoutEffect(() => {
    if (!root.current || !spot.current || typeof ResizeObserver === "undefined") {
      return undefined;
    }
    const observer = new ResizeObserver(() => {
      const outer = root.current?.getBoundingClientRect();
      const inner = spot.current?.getBoundingClientRect();
      if (outer && inner && inner.width > 0 && inner.height > 0) {
        setArea({
          left: inner.left - outer.left,
          top: inner.top - outer.top,
          width: inner.width,
          height: inner.height,
          stageWidth: outer.width,
          stageHeight: outer.height,
        });
      }
    });
    observer.observe(root.current);
    observer.observe(spot.current);
    return () => observer.disconnect();
  }, [root, spot]);

  return area;
}
