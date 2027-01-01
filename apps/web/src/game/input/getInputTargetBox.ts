export function getInputTargetBox(element: HTMLElement): DOMRect {
  const label = element.matches('input[type="radio"], input[type="checkbox"]') ? element.closest("label") : null;
  return (label ?? element).getBoundingClientRect();
}
