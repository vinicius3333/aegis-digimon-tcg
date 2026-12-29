import { useCallback, useEffect, useState, type RefObject } from "react";

type PinnedEdge = "top" | "bottom";

type Params = { list: RefObject<HTMLElement | null>; index: number };

export function usePinnedEdge({ list, index }: Params) {
  const [edge, setEdge] = useState<PinnedEdge>();

  const measure = useCallback(() => {
    const row = list.current?.children[index];
    if (!(row instanceof HTMLElement)) {
      return;
    }
    const above = row.previousElementSibling;
    const below = row.nextElementSibling;
    if (above instanceof HTMLElement && row.offsetTop < above.offsetTop + above.offsetHeight - 1) {
      setEdge("bottom");
    } else if (below instanceof HTMLElement && row.offsetTop + row.offsetHeight > below.offsetTop + 1) {
      setEdge("top");
    } else {
      setEdge(undefined);
    }
  }, [list, index]);

  useEffect(() => {
    measure();
    if (!list.current) {
      return;
    }
    const observer = new ResizeObserver(measure);
    observer.observe(list.current);
    return () => observer.disconnect();
  }, [list, measure]);

  return { edge, measure };
}
