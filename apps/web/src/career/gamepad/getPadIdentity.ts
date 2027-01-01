export function getPadIdentity(element: HTMLElement): string {
  return element.id || element.getAttribute("aria-label") || (element.textContent ?? "").trim() || element.tagName;
}
