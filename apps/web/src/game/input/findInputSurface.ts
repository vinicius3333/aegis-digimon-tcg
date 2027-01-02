import { isInputTargetVisible } from "@/game/input/isInputTargetVisible";

function getLayer(element: HTMLElement): number[] {
  const parent = element.parentElement;
  const layers = parent ? getLayer(parent) : [];
  const z = Number.parseInt(getComputedStyle(element).zIndex, 10);
  if (!Number.isNaN(z)) {
    layers.push(z);
  }
  return layers;
}

function compareLayers(a: HTMLElement, b: HTMLElement) {
  const left = getLayer(a);
  const right = getLayer(b);
  for (let index = 0; index < Math.max(left.length, right.length); index++) {
    const difference = (left[index] ?? 0) - (right[index] ?? 0);
    if (difference) {
      return difference;
    }
  }
  return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}

export function findInputSurface(selector: string): HTMLElement | undefined {
  return Array.from(document.querySelectorAll<HTMLElement>(selector))
    .filter(isInputTargetVisible)
    .sort(compareLayers)
    .at(-1);
}
