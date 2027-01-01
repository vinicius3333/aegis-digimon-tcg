export function isPadChoice(element: HTMLElement): boolean {
  return element.matches(
    ':checked, [aria-current]:not([aria-current="false"]), [aria-selected="true"], [aria-pressed="true"]',
  );
}
