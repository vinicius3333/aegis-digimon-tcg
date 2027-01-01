import { listPadScrollers } from "@/career/gamepad/listPadScrollers";

type Params = { scope: HTMLElement; target: HTMLElement | undefined; x: number; y: number };

type CanScrollParams = { area: HTMLElement; x: number; y: number };

function canScroll({ area, x, y }: CanScrollParams): boolean {
  const down = area.scrollHeight - area.clientHeight;
  const across = area.scrollWidth - area.clientWidth;
  return (
    (y < 0 && area.scrollTop > 0) ||
    (y > 0 && area.scrollTop < down - 1) ||
    (x < 0 && area.scrollLeft > 0) ||
    (x > 0 && area.scrollLeft < across - 1)
  );
}

function getArea(element: HTMLElement): number {
  return element.clientWidth * element.clientHeight;
}

export function scrollPadArea({ scope, target, x, y }: Params): boolean {
  const near = target ? listPadScrollers(target) : [];
  const others = [...scope.querySelectorAll<HTMLElement>("*")]
    .filter((element) => /auto|scroll/.test(getComputedStyle(element).overflowY))
    .sort((first, second) => getArea(second) - getArea(first));
  const area = [...near, ...others].find((element) => canScroll({ area: element, x, y }));
  area?.scrollBy?.({ left: x, top: y, behavior: "instant" });
  return area !== undefined;
}
